<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once 'misc/database.php';
require_once 'misc/misc.php';
require 'proxmox/fetch_details.php';

if ($_SERVER["REQUEST_METHOD"] == "GET") {
    if ($_SESSION["username"]) {
        $username = $_SESSION["username"];

        // proxmox user api
        $api = getUserToken($username);
        $api_token_id = $api[0];
        $api_token_value = $api[1];

        $user_services = [];

        // parse all virtual machines
        $vm_sql = "SELECT * FROM `virtual_machines` WHERE `owner` = ?";
        $vm_stmt = $conn->prepare($vm_sql);
        $vm_stmt->bind_param("s", $username);
        $vm_stmt->execute();
        $vm_result = $vm_stmt->get_result();

        while ($row = $vm_result->fetch_assoc()) {
            $proxmox_vmid = $row["proxmox_vmid"];
            $proxmox_node = $row["proxmox_node"];

            $vm_details = parseVMDetails($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username);

            $vm_data = [
                "service_type" => "virtual_machines",
                "uuid" => $row["uuid"],
                "vcpus" => $vm_details[0],
                "installed_memory" => $vm_details[1],
                "storage_space" => $vm_details[2],
                "friendly_name" => $row["friendly_name"],
                "date_of_creation" => $row["date_of_creation"]
            ];
            array_push($user_services, $vm_data);
        }

        // parse all web hosting
        $webhost_sql = "SELECT * FROM `web_hosting` WHERE `owner` = ?";
        $webhost_stmt = $conn->prepare($webhost_sql);
        $webhost_stmt->bind_param("s", $username);
        $webhost_stmt->execute();
        $webhost_result = $webhost_stmt->get_result();

        while ($web_row = $webhost_result->fetch_assoc()) {
            $proxmox_vmid = $web_row["proxmox_vmid"];
            $proxmox_node = $web_row["proxmox_node"];

            $webhostvm_details = parseVMDetails($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username);

            $webhost_data = [
                "service_type" => "web_hosting",
                "uuid" => $web_row["uuid"],
                "domain_name" => $web_row["domain_name"],
                "vcpus" => $webhostvm_details[0],
                "installed_memory" => $webhostvm_details[1],
                "storage_space" => $webhostvm_details[2],
                "friendly_name" => $web_row["friendly_name"],
                "date_of_creation" => $web_row["date_of_creation"]
            ];
            array_push($user_services, $webhost_data);
        }
        outputMessage("ok", [["message", "Successfully fetched information about {$username}."], ["user_services", $user_services]], true);
    } else {
        outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}