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
require '../proxmox/fetch_details.php';
require '../proxmox/config.php';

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

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $uuid = '';
    if (!isset($_POST["uuid"])) {
        outputMessage("error", [["message", "UUID parameter is required."]], true);
    } else {
        $uuid = $_POST["uuid"];
    }

    // set the database table
    $table = '';
    if (!isset($_POST["service_type"])) {
        outputMessage("error", [["message", "Service type parameter is required."]], true);
    } else if ($_POST["service_type"] == "virtual_machines") {
        $table = "virtual_machines";
    } else if ($_POST["service_type"] == "web_hosting") {
        $table = "web_hosting";
    } else {
        outputMessage("error", [["message", "Please enter valid service_type parameter."]], true);
    }

    $service_data = [];
    $service_status_data = [];

    // parse basic info about service
    $is_admin = checkIfAdmin($username);
    
    $service_sql = "";
    if ($is_admin){ 
        $service_sql = "SELECT * FROM `$table` WHERE `uuid` = ?";
    } else {
        $service_sql = "SELECT * FROM `$table` WHERE `uuid` = ? AND `owner` = ?";
    }
    $service_stmt = $conn->prepare($service_sql);
    
    if ($is_admin) {
        $service_stmt->bind_param("s", $uuid);
    } else {
        $service_stmt->bind_param("ss", $uuid, $username);
    }
    
    $service_stmt->execute();
    if (!$service_result = $service_stmt->get_result()) {
        outputMessage("error", [["message", "Could not lookup information about service under provided UUID. Do you have permission/s to lookup the service?"]], true);
    }

    while ($row = $service_result->fetch_assoc()) {
        $proxmox_vmid = $row["proxmox_vmid"];
        $proxmox_node = $row["proxmox_node"];

        $vm_details = json_decode(parseVMDetails($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username), true);
        
        // parse service status
        if ($is_admin) {
            $service_status_data = json_decode(parseVMStatus($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username, true), true);
        } else {
            $service_status_data = json_decode(parseVMStatus($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username), true);
        }

        // get port forwarding
        $portforward_data = [];

        $portforward_sql = "";
        if ($is_admin){
            $portforward_sql = "SELECT `forward_url`, `port` FROM `forwarding` WHERE `uuid` = ?";
        } else {
            $portforward_sql = "SELECT `forward_url`, `port` FROM `forwarding` WHERE `uuid` = ? AND `owner` = ?";
        }
        $portforward_stmt = $conn->prepare($portforward_sql);
        
        if ($is_admin) {
            $portforward_stmt->bind_param("s", $uuid);
        } else {
            $portforward_stmt->bind_param("ss", $uuid, $username);
        }
        
        $portforward_stmt->execute();
        $portforward_result = $portforward_stmt->get_result();
        if ($portforward_result->num_rows > 0){
            while ($portforward_row = $portforward_result->fetch_assoc()){
                $portforward_data[] = [
                    "port" => $portforward_row["port"],
                    "url" => $portforward_row["forward_url"],
                ];
            }
        }
        
        $db_config = getDBConfig();
        $vm_rowdata = [
            "service_type" => $table,
            "uuid" => $uuid,
            "vcpus" => $vm_details["vcpus"],
            "installed_memory" => $vm_details["installed_memory"],
            "available_space" => $vm_details["available_space"],
            "storage_space" => $vm_details["storage_space"],
            "friendly_name" => $row["friendly_name"],
            "date_of_creation" => $row["date_of_creation"],
            "os" => $row["os_name"],
            "domain_name" => isset($row["domain_name"]) ? $row["domain_name"] : null,
            "domain_registrar" => isset($row["domain_registrar"]) ? $row["domain_registrar"] : null,
            "ftp_user" => isset($row["ftp_user"]) ? $row["ftp_user"] : null,
            "local_hostname" => isset($row["local_hostname"]) ? $row["local_hostname"] : null,
            "forwarding" => $portforward_data,
            "webftp_endpoint" => $table == "web_hosting" ? $db_config["webftp_endpoint"] : "",
            "phpmyadmin_endpoint" => $table == "web_hosting" ? $db_config["phpmyadmin_endpoint"] : "" 
        ];
        array_push($service_data, $vm_rowdata);
    }

    if (!empty($service_data)) {
        outputMessage("ok", [["message", "Successfully fetched information about '$uuid'."], ["data", $service_data], ["service_status", $service_status_data]], true);
    } else {
        outputMessage("error", [["message", "Could not fetch anything about '$uuid'."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER['REQUEST_METHOD']} request method."]], true);
}