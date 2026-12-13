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
require_once 'logs.php';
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
    if (isset($_POST["brand_name"]) && isset($_POST["brand_logo"]) && isset($_POST["whois_api"])) {
        $brand_name = $_POST["brand_name"];
        $brand_logo = $_POST["brand_logo"];
        $whois_api = hash_contents($_POST["whois_api"]);

        $change_sql = "UPDATE `config` SET `brand_name` = ?, `brand_logo` = ?, `whois_api` = ?";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("sss", $brand_name, $brand_logo, $whois_api);
        if ($change_stmt->execute()) {
            $trimmed_logo = trim($brand_logo, 10);
            createLog("Successfully updated brand personalization | Brand Name: {$brand_name}, Brand Logo: {$trimmed_logo}...");
            outputMessage("ok", [["message", "Successfully updated brand personalization."]], true);
        } else {
            createLog("Failed to update brand personalization | Error: {$change_stmt->error}");
            outputMessage("error", [["message", "Failed to update brand personalization. Please try again later."]], true);
        }
    } else if (isset($_POST["smtp_host"]) && isset($_POST["smtp_port"]) && isset($_POST["smtp_username"]) && isset($_POST["smtp_password"])) {
        $smtp_host = $_POST["smtp_host"];
        $smtp_port = (int)$_POST["smtp_port"];
        $smtp_username = $_POST["smtp_username"];
        $smtp_password = hash_contents($_POST["smtp_password"]);

        $change_sql = "UPDATE `config` SET `mailtrap_api` = '', `mailtrap_sender` = '', `smtp_host` = ?, `smtp_port` = ?, `smtp_username` = ?, `smtp_password` = ?";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("siss", $smtp_host, $smtp_port, $smtp_username, $smtp_password);
        if ($change_stmt->execute()) {
            createLog("Successfully updated email configuration | SMTP Host: {$smtp_host}, SMTP Port: {$smtp_port}, SMTP Username: {$smtp_username}");
            outputMessage("ok", [["message", "Successfully updated email configuration."]], true);
        } else {
            createLog("Failed to update email configuration | Error: {$change_stmt->error}");
            outputMessage("error", [["message", "Failed to update email configuration. Please try again later."]], true);
        }
    } else if (isset($_POST["mailtrap_api"]) && isset($_POST["mailtrap_sender"])) {
        $mailtrap_api = hash_contents($_POST["mailtrap_api"]);
        $mailtrap_sender = $_POST["mailtrap_sender"];

        $change_sql = "UPDATE `config` SET `mailtrap_api` = ?, `mailtrap_sender` = ?, `smtp_host` = '', `smtp_port` = '', `smtp_username` = '', `smtp_password` = ''";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("ss", $mailtrap_api, $mailtrap_sender);
        if ($change_stmt->execute()) {
            createLog("Successfully updated email configuration | Mailtrap Sender: {$mailtrap_sender}");
            outputMessage("ok", [["message", "Successfully updated email configuration."]], true);
        } else {
            createLog("Failed to update email configuration | Error: {$change_stmt->error}");
            outputMessage("error", [["message", "Failed to update email configuration. Please try again later."]], true);
        }
    } else if (isset($_POST["enable_tickets"]) && isset($_POST["tickets_limit"])) {
        // tickets limit
        $enable_tickets = filter_var($_POST["enable_tickets"], FILTER_VALIDATE_BOOLEAN);
        $tickets_limit = $_POST["tickets_limit"];

        $tickets_sql = "UPDATE `config` SET `ticket_limit` = ?, `enable_tickets` = ?";
        $tickets_stmt = $conn->prepare($tickets_sql);
        $tickets_stmt->bind_param("si", $tickets_limit, $enable_tickets);
        if (!$tickets_stmt->execute()) {
            createLog("Could not update ticket configuration | Error: {$tickets_stmt->error}");
            outputMessage("error", [["message", "Could not update ticket configuration. Please try again later."]], true);
        } else {
            createLog("Successfully updated ticket configuration | Enable Tickets: {$enable_tickets}, Tickets Limit: {$tickets_limit}");
            outputMessage("ok", [["message", "Successfully updated ticket configuration."]], true);
        }
    } else if (isset($_POST["webftp_endpoint"]) && isset($_POST["phpmyadmin_endpoint"])) {
        // update webftp/phpmyadmin endpoints
        $webftp_endpoint = trim($_POST["webftp_endpoint"]);
        $phpmyadmin_endpoint = trim($_POST["phpmyadmin_endpoint"]);

        $update_sql = "UPDATE `config` SET `webftp_endpoint` = ?, `phpmyadmin_endpoint` = ?";
        $update_stmt = $conn->prepare($update_sql);
        $update_stmt->bind_param("ss", $webftp_endpoint, $phpmyadmin_endpoint);
        if (!$update_stmt->execute()) {
            createLog("Could not update service endpoints configuration | Requested WebFTP Endpoint: {$webftp_endpoint}, Requested PHPMyAdmin Endpoint: {$phpmyadmin_endpoint}");
            outputMessage("error", [["message", "Could not update service endpoints configuration."]], true);
        } else {
            createLog("Successfully updated service endpoints configuration | WebFTP Endpoint: {$webftp_endpoint}, PHPMyAdmin Endpoint: {$phpmyadmin_endpoint}");
            outputMessage("ok", [["message", "Successfully updated service endpoints configuration."]], true);
        }
    } else if (isset($_POST["template_name"]) && isset($_POST["template_codename"]) && isset($_POST["template_vmid"])) {
        // create a new template
        $db_config = getDBConfig();
        $template_storage = $db_config["template_storage"];
        $templates = json_decode($template_storage, true);

        // if templates is not array (no records), initialise a new array
        if (!is_array($templates)) {
            $templates = [];
        }

        // add a new template
        $templates[] = [
            "display_name" => $_POST["template_name"],
            "codename" => $_POST["template_codename"],
            "vmid" => $_POST["template_vmid"]
        ];

        $template_storage = json_encode($templates);
        
        // save it back to database
        $save_sql = "UPDATE `config` SET `template_storage` = ?";
        $save_stmt = $conn->prepare($save_sql);
        $save_stmt->bind_param("s", $template_storage);
        if (!$save_stmt->execute()) {
            outputMessage("error", [["message", "Could not update template storage. Please try again later."]], true);
        } else {
            outputMessage("ok", [["message", "Successfully created template."]], true);
        }
    } else if (isset($_POST["template_delete"]) && isset($_POST["template_codename"])) {
        $db_config = getDBConfig();
        $template_storage = $db_config["template_storage"];
        $templates = json_decode($template_storage, true);

        $template_codename = $_POST["template_codename"];

        // find and remove the template
        $templates = array_values(array_filter($templates, function ($template) use ($template_codename) {
            return ($template["codename"] ?? null) !== $template_codename;
        }));

        $template_storage = json_encode($templates);
        // save back to database
        $save_sql = "UPDATE `config` SET `template_storage` = ?";
        $save_stmt = $conn->prepare($save_sql);
        $save_stmt->bind_param("s", $template_storage);
        if (!$save_stmt->execute()) {
            outputMessage("error", [["message", "Could not update template storage. Please try again later."]], true);
        } else {
            outputMessage("ok", [["message", "Successfully deleted template #{$template_codename}"]], true);
        }
    } else {
        outputMessage("error", [["message", "Request is missing required parameters. Please try again later."]], true);
    }
}
