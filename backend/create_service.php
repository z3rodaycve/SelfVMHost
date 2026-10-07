<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require 'proxmox/assign_resources.php';
require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'proxmox/config.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if ($_SESSION["username"]) {
        $username = $_SESSION["username"];

        // service configuration
        $service_owner = isset($_POST["service_owner"]) ? $_POST["service_owner"] : $username;
        $service_type = $_POST["service_type"];
        $service_length = isset($_POST["service_length"]) ? (int)$_POST["service_length"] : 'N/A';

        // virtual machine configuration
        $vcpu = $_POST["vcpu"];
        $cpu_sockets = $_POST["cpu_sockets"];
        $ram_memory = $_POST["ram_memory"];
        $network_face = $_POST["network_face"];
        $scsi_disk = isset($_POST["scsi_disk"]) ? $_POST["scsi_disk"] : null;
        $virtio_disk = isset($_POST["virtio_disk"]) ? $_POST["virtio_disk"] : null;
        $virtio_disk = isset($_POST["virtio_disk"]) ? $_POST["virtio_disk"] : null;
        $ide_disk = isset($_POST["ide_disk"]) ? $_POST["ide_disk"] : null;
        $sata_disk = isset($_POST["sata_disk"]) ? $_POST["sata_disk"] : null;

        // web hosting
        $domain_name = isset($_POST["domain_name"]) ? $_POST["domain_name"] : null;
        $allow_portforwarding = isset($_POST["allow_portforwarding"]) ? boolval($_POST["allow_portforwarding"]) : False;

        if (empty($service_type)) {
            outputMessage("error", [["message", "Service type cannot be empty. Please try again."]], true);
        }

        // proxmox user api
        $api = getUserToken($username);
        $api_token_id = $api[0];
        $api_token_value = $api[1];
        $vmid = 0;
        $prefered_node = getDBConfig()["nodes"];

        // get usable vmid
        $vmid_range = explode('-', getDBConfig()["vmid_range"]);
        $service_vmid = 0;

        if ($service_type == "virtual_machines"){
            $db_table = "virtual_machines";
        } else if ($service_type == "web_hosting") {
            $db_table = "web_hosting";
        } else {
            outputMessage("error", [["message", "Unknown service type"]], true);
        }
        $vmid_sql = "SELECT `proxmox_vmid` FROM $db_table WHERE `proxmox_vmid` BETWEEN ? AND ? ORDER BY `proxmox_vmid` ASC";
        $vmid_stmt = $conn->prepare($vmid_sql);
        $vmid_stmt->bind_param("ss", $vmid_range[0], $vmid_range[1]);
        $vmid_stmt->execute();
        $vmid_result = $vmid_stmt->get_result();

        $used_vmids = [];

        while ($vmid_row = $vmid_result->fetch_assoc()) {
            array_push($used_vmids, (int)$vmid_row['proxmox_vmid']);
        }

        for ($vmid = $vmid_range[0]; $vmid <= $vmid_range[1]; $vmid++) {
            if (!in_array($vmid, $used_vmids, true)) {
                $service_vmid = $vmid;
                break;
            }
        }

        $result = createVirtualMachine($prefered_node, $api_token_id, $api_token_value, $username, $service_vmid, $vcpu, $cpu_sockets, $ram_memory, $network_face, $scsi_disk, $virtio_disk, $ide_disk, $sata_disk);
        if (!isset($result->data)){
            outputMessage("error", [["message", "Failed to create {$service_type}. Please try again later."]], true);
        }

        // save service to user
        $uuid = generateUUID();
        $friendly_name = '';
        $current_date = date("Y-m-d H:i:s");
        $expiry_date = date("Y-m-d H:i:s", strtotime($current_date) + (int)$service_length);

        $service_sql = "INSERT INTO `services` (`service_type`, `uuid`, `owner`, `created_date`, `expiry_date`) VALUES (?, ?, ?, ?, ?)";
        $service_stmt = $conn->prepare($service_sql);
        $service_stmt->bind_param("sssss", $service_type, $uuid, $service_owner, $current_date, $expiry_date);
        if (!$service_stmt->execute()) {
            outputMessage("error", [["message", "Failed to save service to the service owner. Please try again."]], true);
        }

        if ($service_type == "virtual_machines") {
            $vm_sql = "INSERT INTO `virtual_machines` (`uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `allow_portforwarding`, `date_of_creation`, `owner`) VALUES (?,?,?,?,?,?,?)";
            $vm_stmt = $conn->prepare($vm_sql);
            $vm_stmt->bind_param("sssssss", $uuid, $friendly_name, $service_vmid, $prefered_node, $allow_portforwarding, $current_date, $service_owner);
            $vm_stmt->execute();
        } else if ($service_type == "web_hosting") {
            $webhost_sql = "INSERT INTO `virtual_machines` (`uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `domain_name`, `allow_portforwarding`, `date_of_creation`, `owner`) VALUES (?,?,?,?,?,?,?,?)";
            $webhost_stmt = $conn->prepare($webhost_sql);
            $webhost_stmt->bind_param("ssssssss", $uuid, $friendly_name, $service_vmid, $prefered_node, $allow_portforwarding, $domain_name, $current_date, $service_owner);
            $webhost_stmt->execute();
        }
        outputMessage("ok", [["message", "Successfully created a new {$service_type}."], ["uuid", $uuid]], true);
    } else {
        outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
