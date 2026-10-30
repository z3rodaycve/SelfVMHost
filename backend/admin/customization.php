<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once '../misc/database.php';
require_once '../misc/misc.php';
require '../proxmox/config.php';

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
    $db_config = json_encode(getDBConfig());
    outputMessage("ok", [["message", "Successfully fetched database config."], ["data", $db_config]], true);
} else if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["brand_name"]) || !isset($_POST["brand_logo"])){
        outputMessage("error", [["message", "Request is missing required parameters. Please try again later."]], true);
    }

    $brand_name = $_POST["brand_name"];
    $brand_logo = $_POST["brand_logo"];

    $change_sql = "UPDATE `config` SET `brand_name` = ?, `brand_logo` = ?";
    $change_stmt = $conn->prepare($change_sql);
    $change_stmt->bind_param("ss", $brand_name, $brand_logo);
    if ($change_stmt->execute()){
        outputMessage("ok", [["message", "Successfully updated brand personalization."]], true);
    } else {
        outputMessage("error", [["message", "Failed to update brand personalization. Please try again later."]], true);
    }
}
?>