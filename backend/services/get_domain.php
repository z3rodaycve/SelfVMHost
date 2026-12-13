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
    if (checkIfAdmin($username)) {
        if (!isset($_POST["action"])) {
            outputMessage("error", [["message", "Action is required to continue. Please try again."]], true);
        }

        $action = $_POST["action"];
        $domain = isset($_POST["domain"]) ? $_POST["domain"] : null;
        $save_res = isset($_POST["save_res"]) ? boolval($_POST["save_res"]) : false;
        $uuid = isset($_POST["uuid"]) ? $_POST["uuid"] : null;

        if ($action == "whois") {
            $whois_response = whois($domain);
            $whois_data = json_decode($whois_response, true);

            if (!isset($whois_data["status"])) {
                // update registrar in sql
                if ($save_res == true) {
                    $update_reg_sql = "UPDATE `web_hosting` SET `domain_registrar` = ? WHERE `uuid` = ?";
                    $update_reg_stmt = $conn->prepare($update_reg_sql);
                    $update_reg_stmt->bind_param("ss", $whois_data["registrar"], $uuid);
                    if (!$update_reg_stmt->execute()) {
                        outputMessage("error", [["message", "Failed to update domain registrar in database. Please try again later."]], true);
                    }
                }

                outputMessage("ok", [["message", "Successfully parsed information about {$domain}."], ["whois", json_encode($whois_data)]], true);
            } else {
                outputMessage("error", [["Error thrown on WHOIS API endpoint. Please try again later."], ["error_log", $whois_response]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "You do not have permission to view this page."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER['REQUEST_METHOD']} request method."]], true);
}