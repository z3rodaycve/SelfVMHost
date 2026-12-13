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
require '../proxmox/fetch_details.php';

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

if ($_SERVER["REQUEST_METHOD"] == "GET") {
    if (checkIfAdmin($username)) {
        $db_config = getDBConfig();
        $storage_options = parseStorageOptions($db_config["nodes"]);
        $network_options = parseNetworkOptions($db_config["nodes"]);
        $node_info = parseNodeInfo($db_config["nodes"]);

        outputMessage("ok", [["storage", $storage_options], ["network", $network_options], ["node_info", $node_info]], true);
    } else {
        outputMessage("error", [["message", "You do not have permission to view this page."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER['REQUEST_METHOD']} request method."]], true);
}