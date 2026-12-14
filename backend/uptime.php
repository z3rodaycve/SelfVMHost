<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'proxmox/fetch_details.php';

// Check for session
$username = "";
if (!isset($_SESSION["username"])) {
    outputMessage("error", [["message", "You must be logged in in order to see this page. Please try again later."]], true);
} else {
    $username = $_SESSION["username"];
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    // Changing UPTIME configuration
    if (checkIfAdmin($username) && isset($_POST["enable_cpu"]) && isset($_POST["enable_ram"]) && isset($_POST["enable_iodelay"]) && isset($_POST["enable_network"])) {
        $new_config = [
            "enable_cpu" => filter_var($_POST["enable_cpu"], FILTER_VALIDATE_BOOLEAN),
            "enable_ram" => filter_var($_POST["enable_ram"], FILTER_VALIDATE_BOOLEAN),
            "enable_iodelay" => filter_var($_POST["enable_iodelay"], FILTER_VALIDATE_BOOLEAN),
            "enable_network" => filter_var($_POST["enable_network"], FILTER_VALIDATE_BOOLEAN)
        ];
        $new_config = json_encode($new_config);

        // save new config to database
        $save_sql = "UPDATE `config` SET `uptime_configuration` = ?";
        $save_stmt = $conn->prepare($save_sql);
        $save_stmt->bind_param("s", $new_config);
        if ($save_stmt->execute()) {
            outputMessage("ok", [["message", "Successfully saved uptime configuration."]], true);
        } else {
            outputMessage("error", [["message", "Could not save uptime configuration."]], true);
        }
    }

    $db_config = getDBConfig();
    $uptime_config = json_decode($db_config["uptime_configuration"]);
    $proxmox_node = $db_config["nodes"];
    $timeframe = $_POST["timeframe"] ?: "";

    // Parsing UPTIME configuration
    if (checkIfAdmin($username) && isset($_POST["check_config"])) {
        if ($uptime_config) {
            outputMessage("ok", [["message", "Successfully parsed uptime configuration."], ["uptime_config", json_encode($uptime_config)]], true);
        }
    }

    $rdd_data = parseUptimeStatistics($proxmox_node, $timeframe);

    if (isset($rdd_data->data)) {
        $rdd_data = $rdd_data->data[0];
        $cpu_usage = round($rdd_data->cpu * 100, 2);
        $ram_usage = round(($rdd_data->memused / $rdd_data->memtotal) * 100, 2);
        $io_delay = round($rdd_data->iowait * 100, 2);

        $netin = $rdd_data->netin / 1024;
        $netout = $rdd_data->netout / 1024;
        $network_in = $netin > 1024 ? round($netin / 1024, 2) . ' MB/s' : round($netin, 2) . ' KB/s';
        $network_out = $netout > 1024 ? round($netout / 1024, 2) . ' MB/s' : round($netout, 2) . ' KB/s';

        $statistics = [
            "cpu_usage" => $uptime_config->enable_cpu ? "{$cpu_usage}%" : "",
            "ram_usage" => $uptime_config->enable_ram ? "{$ram_usage}%" : "",
            "io_delay" => $uptime_config->enable_iodelay ? "{$io_delay}%" : "",
            "network_in" => $uptime_config->enable_network ? $network_in : "",
            "network_out" => $uptime_config->enable_network ? $network_out : ""
        ];
        outputMessage("ok", [["message", "Successfully parsed uptime statistics."], ["uptime", $statistics]], true);
    } else {
        outputMessage("error", [["message", "Could not parse uptime statistics. Please try again later."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}