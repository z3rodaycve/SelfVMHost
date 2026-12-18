<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';
require __DIR__ . '/../proxmox/fetch_details.php';

$username = '';
$api_token_id = '';
$api_token_value = '';
if ($_SESSION["username"]) {
    $api = getUserToken($_SESSION["username"]);
    $api_token_id = $api[0];
    $api_token_value = $api[1];
    $username = $_SESSION["username"];
} else {
    outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
}

function fetch_overview()
{
    global $conn, $username, $api_token_id, $api_token_value;

    $vm_data = [];
    $webhost_data = [];

    // parse all virtual machines
    $vm_sql = "SELECT * FROM `virtual_machines` WHERE `owner` = ?";
    $vm_stmt = $conn->prepare($vm_sql);
    $vm_stmt->bind_param("s", $username);
    $vm_stmt->execute();
    $vm_result = $vm_stmt->get_result();

    while ($row = $vm_result->fetch_assoc()) {
        $proxmox_vmid = $row["proxmox_vmid"];
        $proxmox_node = $row["proxmox_node"];

        $vm_details = json_decode(parseVMDetails($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username), true);

        $vm_rowdata = [
            "service_type" => "virtual_machines",
            "uuid" => $row["uuid"],
            "vcpus" => $vm_details["vcpus"],
            "installed_memory" => $vm_details["installed_memory"],
            "storage_space" => $vm_details["storage_space"],
            "friendly_name" => $row["friendly_name"],
            "date_of_creation" => $row["date_of_creation"]
        ];
        array_push($vm_data, $vm_rowdata);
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

        $webhostvm_details = json_decode(parseVMDetails($proxmox_vmid, $proxmox_node, $api_token_id, $api_token_value, $username));

        $webhost_rowdata = [
            "service_type" => "web_hosting",
            "uuid" => $web_row["uuid"],
            "domain_name" => $web_row["domain_name"],
            "vcpus" => $webhostvm_details->vcpus,
            "installed_memory" => $webhostvm_details->installed_memory,
            "storage_space" => $webhostvm_details->storage_space,
            "friendly_name" => $web_row["friendly_name"],
            "date_of_creation" => $web_row["date_of_creation"]
        ];
        array_push($webhost_data, $webhost_rowdata);
    }
    return [["message", "Successfully fetched information about {$username}."], ["vm_data", $vm_data], ["webhost_data", $webhost_data]];
}

if (basename(__FILE__) != basename($_SERVER["SCRIPT_FILENAME"])) {
    // workaround fix for require_once/require
} else if ($_SERVER["REQUEST_METHOD"] == "GET") {
    outputMessage("ok", fetch_overview(), true);
} else if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST["uuid"]) && isset($_POST["service_type"])) {
    $table = '';
    $is_admin = checkIfAdmin($username);

    if ($_POST["service_type"] == "virtual_machines") {
        $table = "virtual_machines";
    } else if ($_POST["service_type"] == "web_hosting") {
        $table = "web_hosting";
    } else {
        outputMessage("error", [["message", "Invalid service type."]], true);
    }

    if ($is_admin) {
        $serviceowner_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$table` WHERE `uuid` = ?";
        $serviceowner_stmt = $conn->prepare($serviceowner_sql);
        $serviceowner_stmt->bind_param("s", $_POST["uuid"]);
    } else {
        $serviceowner_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$table` WHERE `owner` = ? AND `uuid` = ?";
        $serviceowner_stmt = $conn->prepare($serviceowner_sql);
        $serviceowner_stmt->bind_param("ss", $username, $_POST["uuid"]);
    }

    $serviceowner_stmt->execute();
    $serviceowner_result = $serviceowner_stmt->get_result();

    if ($serviceowner_result->num_rows == 1) {
        $row = $serviceowner_result->fetch_assoc();

        if ($is_admin) {
            $service_status = parseVMStatus($row["proxmox_vmid"], $row["proxmox_node"], $api_token_id, $api_token_value, $username, true);
        } else {
            $service_status = parseVMStatus($row["proxmox_vmid"], $row["proxmox_node"], $api_token_id, $api_token_value, $username);
        }

        if (count((array)$service_status) > 0) {
            outputMessage("ok", [["message", "Successfully retrieved service status."], ["service_status", $service_status]], true);
        } else {
            outputMessage("error", [["message", "Could not retrieve service status. Please try again later."]], true);
        }
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
