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
require_once '../proxmox/config.php';

if (!$_SESSION["username"]) {
    outputMessage("error", [["error", "In order to access this site you must be logged in."]], true);
}

if (!checkIfAdmin($_SESSION["username"])) {
    outputMessage("error", [["message", "You do not have permission to view this page."]], true);
}

if (isset($_POST["network_interface"])) {
    // Statistics by network interface

    $network_interface = $_POST["network_interface"];

    $service_sql = "SELECT `proxmox_vmid` FROM (SELECT `proxmox_vmid` FROM `virtual_machines` WHERE `network` = ? UNION ALL SELECT `proxmox_vmid` FROM `web_hosting` WHERE `network` = ?) AS vmids";
    $service_stmt = $conn->prepare($service_sql);
    $service_stmt->bind_param("ss", $network_interface, $network_interface);
    $service_stmt->execute();
    if (!$service_result = $service_stmt->get_result()) {
        outputMessage("error", [["message", "Could not lookup information about service under provided UUID. Do you have permission/s to lookup the service?"]], true);
    }

    $vmids = [];
    while ($row = $service_result->fetch_assoc()) {
        array_push($vmids, $row["proxmox_vmid"]);
    }

    $data = [
        "usedby" => $vmids,
        "used_count" => count($vmids),
    ];

    outputMessage("ok", [["message", "Successfully fetched statistics for network interface/s."], ["data", $data]], true);
} else if (isset($_POST["service_templates"])) {
    // Statistics by service template

    // get all templates
    $db_config = getDBConfig();

    // get most used template
    $mostused_sql = "SELECT `os_name`, COUNT(`os_name`) AS `count` FROM `virtual_machines` GROUP BY `os_name` ORDER BY `count` DESC LIMIT 1";
    $mostused_stmt = $conn->prepare($mostused_sql);
    $mostused_stmt->execute();
    if (!$mostused_result = $mostused_stmt->get_result()) {
        outputMessage("error", [["message", "Could not lookup information about most used service template. Please try again later."]], true);
    }

    $row = $mostused_result->fetch_assoc();
    
    $data = [
        "templates" => $db_config["template_storage"],
        "webftp_endpoint" => $db_config["webftp_endpoint"],
        "phpmyadmin_endpoint" => $db_config["phpmyadmin_endpoint"],
        "most_used" => $row["os_name"],
        "most_used_count" => $row["count"]
    ];
    outputMessage("ok", [["message", "Successfully fetched statistics for service templates."], ["data", json_encode($data)]], true);
}