<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once '../misc/database.php';
require_once '../misc/misc.php';
require_once '../proxmox/actions.php';

$username = '';
$api_token_id = '';
$api_token_value = '';
if ($_SESSION["username"]) {
    $username = $_SESSION["username"];
    $api = getUserToken($_SESSION["username"]);
    $api_token_id = $api[0];
    $api_token_value = $api[1];
} else {
    outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["command"]) || !isset($_POST["uuid"])) {
        outputMessage("error", [["message", "One or more required parameters (command, uuid) are missing. Please try again later."]], true);
    }

    $command = $_POST["command"];
    $uuid = $_POST["uuid"];
    // get service_type from uuid
    $check_sql = "SELECT `service_type` FROM `services` WHERE `owner` = ? AND `uuid` = ?";
    $check_stmt = $conn->prepare($check_sql);
    $check_stmt->bind_param("ss", $username, $uuid);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();

    if ($check_result->num_rows == 1) {
        $check_row = $check_result->fetch_assoc();

        // get service VMID
        $service_table = $check_row['service_type'] === 'virtual_machines' ? 'virtual_machines' : ($check_row['service_type'] === 'web_hosting' ? 'web_hosting' : null);
        if ($service_table === null) {
            outputMessage("error", [["message", "Invalid service type."]], true);
        }
        $service_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$service_table` WHERE `uuid` = ? AND `owner` = ?";
        $service_stmt = $conn->prepare($service_sql);
        $service_stmt->bind_param("ss", $uuid, $username);
        $service_stmt->execute();
        $service_result = $service_stmt->get_result()->fetch_assoc();

        if (!$service_result) {
            outputMessage("error", [["message", "Service details could not be found."]], true);
        }
        $vmid = $service_result["proxmox_vmid"];
        $preferred_node = $service_result["proxmox_node"];

        $command_response = executeCommandVirtualMachine($preferred_node, $vmid, $command);

        if (isset($command_response["stdout"])){
            outputMessage("ok", [["message", "Successfully executed command."], ["stdout", $command_response["stdout"]], ["stderr", $command_response["stderr"]], ["exitcode", $command_response["exitcode"]]], true);
        } else {
            outputMessage("error", [["message", "Could not execute provided command. Please try again later."]], true);
        }
    } else {
        outputMessage("error", [["message", "Could not find the service specified. Do you have permissions for the service?"]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER['REQUEST_METHOD']} request method."]], true);
}