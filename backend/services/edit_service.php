<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once '../misc/misc.php';
require_once '../proxmox/config.php';
require_once '../proxmox/assign_resources.php';

// Check for session
$username = "";
if (!isset($_SESSION["username"])) {
    outputMessage("error", [["message", "You must be logged in in order to see this page."]], true);
} else {
    $username = $_SESSION["username"];
}

// Check if user is admin
if (!checkIfAdmin($username)) {
    outputMessage("error", [["message", "You do not have the permission to view this page."]], true);
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!isset($_POST["service_type"]) || !isset($_POST["vmid"]) || !isset($_POST["vcpu"]) || !isset($_POST["ram_memory"]) || !isset($_POST["network_face"]) || !isset($_POST["system_disk"])) {
        outputMessage("error", [["message", "One or more parameters is missing from the request. Please try again later."]], true);
    }

    $service_type = $_POST["service_type"];
    $uuid = $_POST["uuid"];
    $vmid = empty($_POST["vmid"]) ? 0 : $_POST["vmid"];
    $friendly_name = $_POST["friendly_name"];
    $vcpu = empty($_POST["vcpu"]) ? 0 : $_POST["vcpu"];
    $ram_memory = empty($_POST["ram_memory"]) ? 0 : $_POST["ram_memory"];
    $network_face = empty($_POST["network_face"]) ? null : $_POST["network_face"];
    $system_disk = empty($_POST["system_disk"]) ? 0 : $_POST["system_disk"];
    $domain = empty($_POST["domain"]) ? null : $_POST["domain"];
    $owner = empty($_POST["owner"]) ? null : $_POST["owner"];

    $prefered_node = getDBConfig()["nodes"];

    $update_response = updateVirtualMachine($prefered_node, $vmid, $vcpu, $ram_memory, $network_face, $system_disk);

    $table = "";
    if ($service_type == "virtual_machines") {
        $table = "virtual_machines";
    } else if ($service_type == "web_hosting") {
        $table = "web_hosting";
    } else {
        outputMessage("error", [["message", "Unknown service type. Please try again later."]], true);
    }

    // change domain name (for web-hosting)
    if ($service_type == "web_hosting") {
        if ($domain != null) {
            $change_sql = "UPDATE `$table` SET `domain_name` = ? WHERE `uuid` = ?";
            $change_stmt = $conn->prepare($change_sql);
            $change_stmt->bind_param("ss", $domain, $uuid);
            if (!$change_stmt->execute()) {
                outputMessage("error", [["message", "Error while trying to update domain name for web-hosting - VMID {$vmid}"]], true);
            }
        }
    }

    // change owner
    $check_owner = "SELECT `owner` FROM `$table` WHERE `uuid` = ?";
    $check_owner_stmt = $conn->prepare($check_owner);
    $check_owner_stmt->bind_param("s", $uuid);
    $check_owner_stmt->execute();
    $check_owner_result = $check_owner_stmt->get_result();
    $original_owner = $check_owner_result->fetch_assoc()["owner"];

    if ($owner != $original_owner) {
        // get new owner ssh keys
        $ssh_key_sql = "SELECT `ssh_keys` FROM `accounts` WHERE `username` = ?";
        $ssh_key_stmt = $conn->prepare($ssh_key_sql);
        $ssh_key_stmt->bind_param("s", $owner);
        $ssh_key_stmt->execute();
        $ssh_key_result = $ssh_key_stmt->get_result();
        $ssh_keys = json_decode($ssh_key_result->fetch_assoc()["ssh_keys"], true);

        $ssh_keys = implode("\n", $ssh_keys);
        updateSSHKeys($prefered_node, "", "", "", $vmid, $ssh_keys, true);
    }

    $edit_owner_sql = "UPDATE `$table` SET `owner` = ? WHERE `uuid` = ?";
    $edit_owner_stmt = $conn->prepare($edit_owner_sql);
    $edit_owner_stmt->bind_param("ss", $owner, $uuid);
    if (!$edit_owner_stmt->execute()) {
        outputMessage("error", [["message", "Could not update $table owner."]], true);
    }

    $service_owner_sql = "UPDATE `services` SET `owner` = ? WHERE `uuid` = ?";
    $service_owner_stmt = $conn->prepare($service_owner_sql);
    $service_owner_stmt->bind_param("ss", $owner, $uuid);
    if (!$service_owner_stmt->execute()){
        outputMessage("error", [["message", "Could not update service owner."]], true);
    }

    $forwarding_owner_sql = "UPDATE `forwarding` SET `owner` = ? WHERE `uuid` = ?";
    $forwarding_owner_stmt = $conn->prepare($forwarding_owner_sql);
    $forwarding_owner_stmt->bind_param("ss", $owner, $uuid);
    if (!$forwarding_owner_stmt->execute()) {
        outputMessage("error", [["message", "Could not update forwarding rules."]], true);
    }

    editOwner($vmid, $original_owner, $owner); // change proxmox permissions


    // change friendly name
    $change_sql = "UPDATE `$table` SET `friendly_name` = ? WHERE `uuid` = ?";
    $change_stmt = $conn->prepare($change_sql);
    $change_stmt->bind_param("ss", $friendly_name, $uuid);
    if ($change_stmt->execute()) {
        if ($update_response->data) {
            outputMessage("ok", [["message", "Successfully updated virtual machine - VMID {$vmid}"]], true);
        } else {
            if ($system_disk > 0) {
                outputMessage("ok", [["message", "Successfully updated virtual machine - VMID {$vmid}"]], true);
            } else if ($vcpu == 0 && $ram_memory == 0 && $network_face == 0 && $system_disk == 0) {
                outputMessage("ok", [["message", "Successfully updated virtual machine - VMID {$vmid}"]], true);
            } else {
                outputMessage("error", [["message", "Error while trying to update service - VMID {$vmid}"]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "Error while trying to update service friendly name - VMID {$vmid}"]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
