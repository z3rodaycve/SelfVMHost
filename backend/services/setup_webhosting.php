<?php
session_start();
define('is_backend', true);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';

$username = '';
if ($_SESSION["username"]) {
    $username = $_SESSION["username"];
} else {
    outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["uuid"]) || !isset($_POST["type"])) {
        outputMessage("error", [["message", "Web-hosting UUID / setup type is required to continue."]], true);
    }

    $uuid = $_POST["uuid"];
    $type = $_POST["type"];

    // check if UUID is web-hosting and not virtual machine service
    $uuid_sql = "SELECT `friendly_name` FROM `web_hosting` WHERE `uuid` = ?";
    $uuid_stmt = $conn->prepare($uuid_sql);
    $uuid_stmt->bind_param("s", $uuid);
    $uuid_stmt->execute();
    $uuid_result = $uuid_stmt->get_result();
    if ($uuid_result->num_rows == 0) {
        outputMessage("error", [["message", "Invalid web-hosting UUID (either invalid UUID, or specified UUID does not belong to web-hosting)"]], true);
    }

    // check if web-hosting already finished setup
    $forward_check_sql = "SELECT `forward_url`, `forward_dnsrecord`, `cloudflare_owner` FROM `forwarding` WHERE `uuid` = ? AND `owner` = ? AND `port` = 80";
    $forward_check_stmt = $conn->prepare($forward_check_sql);
    $forward_check_stmt->bind_param("ss", $uuid, $username);
    $forward_check_stmt->execute();

    $forward_check_result = $forward_check_stmt->get_result();

    if ($forward_check_result->num_rows !== 1) {
        outputMessage("error", [["message", "Could not find web-hosting forwarding entry. Please try again later."]], true);
    }

    $forward_check_row = $forward_check_result->fetch_assoc();

    if ($forward_check_row["cloudflare_owner"] == "EXTERNAL") {
        if ($type == "check") {
            outputMessage("ok", [["message", "Web-hosting setup was already completed."], ["state", "already_finished"]], true);
        }

        //  if setup was already done, kill the process
        outputMessage("error", [["message", "Web-hosting setup was already completed previously. If you need to set it up again, contact administrator."], ["state", "already_finished"]], true);
    }

    if ($type == "check"){
        outputMessage("ok", [["message", "Web-hosting setup has not been completed yet."], ["state", "notfinished"], ["dns_target", $forward_check_row["forward_dnsrecord"]], ["dns_name", $forward_check_row["forward_url"]]], true);
    }

    //  if setup was not done, continue with the update process

    // update forwarding entry
    $forward_sql = "UPDATE `forwarding` SET `cloudflare_owner` = 'EXTERNAL' WHERE `uuid` = ? AND `owner` = ? AND `port` = 80";
    $forward_stmt = $conn->prepare($forward_sql);
    $forward_stmt->bind_param("ss", $uuid, $username);
    if (!$forward_stmt->execute()) {
        outputMessage("error", [["message", "Could not complete web-hosting setup. Please try again later."]], true);
    }
    outputMessage("ok", [["message", "Successfully completed web-hosting setup."], ["state", "finished"]], true);
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
