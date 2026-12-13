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

if ($_SERVER['REQUEST_METHOD'] == "GET") {
    $fetched_users = [];
    $fetched_vms = [];
    $fetched_webhosting = [];

    // fetch users
    $user_sql = "SELECT `username`, `email`, `2FA`, `role`, `registry_date`, `lastlogin_date`, `email_verified` FROM `accounts`";
    $user_stmt = $conn->prepare($user_sql);
    $user_stmt->execute();
    $user_result = $user_stmt->get_result();

    while ($user_row = $user_result->fetch_assoc()) {
        $fetched_users[$user_row["username"]] = $user_row;
    }

    // fetch vms
    $vms_sql = "SELECT `uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `allow_portforwarding`, `date_of_creation`, `os_name`, `network`, `owner` FROM `virtual_machines`";
    $vms_stmt = $conn->prepare($vms_sql);
    $vms_stmt->execute();
    $vms_result = $vms_stmt->get_result();

    while ($vms_row = $vms_result->fetch_assoc()) {
        $vm_details = json_decode(parseVMDetails($vms_row["proxmox_vmid"], $vms_row["proxmox_node"], '', '', '', true));
        $vm_data = [
            'vm_db' => $vms_row,
            'vm_data' => $vm_details
        ];

        $fetched_vms[$vms_row["proxmox_vmid"]] = $vm_data;
    }

    // fetch webhosting
    $webhost_sql = "SELECT `uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `domain_name`, `domain_registrar`, `date_of_creation`, `owner` FROM `web_hosting`";
    $webhost_stmt = $conn->prepare($webhost_sql);
    $webhost_stmt->execute();
    $webhost_result = $webhost_stmt->get_result();

    while ($webhost_row = $webhost_result->fetch_assoc()){
        $webhost_details = json_decode(parseVMDetails($webhost_row["proxmox_vmid"], $webhost_row["proxmox_node"], '', '', '', true));
        $webhost_data = [
            'webhost_db' => $webhost_row,
            'webhost_data' => $webhost_details
        ];

        $fetched_webhosting[$webhost_row["proxmox_vmid"]] = $webhost_data;
    }
    $db_config = getDBConfig();
    $fetched_data = [
        'users' => $fetched_users,
        'vms' => $fetched_vms,
        'webhost' => $fetched_webhosting,
        'brand_name' => $db_config['brand_name']
    ];
    outputMessage("ok", [["message", "Successfully parsed information."], ["data", $fetched_data]], true);
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}