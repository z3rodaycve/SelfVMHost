<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

session_start();
define('is_backend', true);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';
require_once __DIR__ . '/../proxmox/actions.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!isset($_SESSION["username"])) {
        outputMessage("error", [["message", "You must be logged in order to continue."]], true);
    }

    if (!isset($_POST["uuid"]) or !isset($_POST["service_type"]) or !isset($_POST["action_type"])) {
        outputMessage("error", [["message", "UUID/service/action type parameters were not set"]], true);
    }

    $username = $_SESSION["username"];
    $uuid = $_POST["uuid"];
    $service_type = $_POST["service_type"];
    $action_type = $_POST["action_type"];
    $table = '';

    if ($service_type == "virtual_machines") {
        $table = "virtual_machines";
    } else if ($service_type == "web_hosting") {
        $table = "web_hosting";
    }

    $proxmox_node = '';
    $proxmox_vmid = '';

    // proxmox user api
    $api = getUserToken($username);
    $api_token_value = $api[1];

    // check for UUID in table
    $check_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$table` WHERE `uuid` = ?";
    $check_stmt = $conn->prepare($check_sql);
    $check_stmt->bind_param("s", $uuid);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();

    if ($check_result->num_rows > 0) {
        $row = $check_result->fetch_assoc();
        $proxmox_node = $row["proxmox_node"];
        $proxmox_vmid = $row["proxmox_vmid"];
    } else {
        outputMessage("error", [["message", "Could not find {$table} with the provided UUID."]], true);
    }

    $action_result = actionVirtualMachine($proxmox_node, $api_token_value, $username, $proxmox_vmid, $action_type);

    if ($action_result->data) {
        if ($action_type == "delete") {
            $delete_sql = "DELETE FROM `$table` WHERE `uuid` = ?";
            $delete_stmt = $conn->prepare($delete_sql);
            $delete_stmt->bind_param("s", $uuid);
            if ($delete_stmt->execute()) {
                $delete_service_sql = "DELETE FROM `services` WHERE `uuid` = ?";
                $delete_service_stmt = $conn->prepare($delete_service_sql);
                $delete_service_stmt->bind_param("s", $uuid);
                if ($delete_service_stmt->execute()) {
                    outputMessage("ok", [["message", "Successfully deleted UUID ({$uuid})."]], true);
                } else {
                    outputMessage("error", [["message", "Could not delete/unlink service UUID ({$uuid})."]], true);
                }
            } else {
                outputMessage("error", [["message", "Could not delete service from database - UUID ({$uuid})."]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "Could not perform action ({$action_type}) to UUID ({$uuid})."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER["REQUEST_METHOD"]} request method."]], true);
}