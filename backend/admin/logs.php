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

// create log
function createLog($log_data)
{
    global $conn;

    $current_date = date("Y-m-d H:i:s");

    $create_log_sql = "INSERT INTO `logs` (`log_date`, `log_data`) VALUES (?, ?)";
    $create_log_stmt = $conn->prepare($create_log_sql);
    $create_log_stmt->bind_param("ss", $current_date, $log_data);
    if (!$create_log_stmt->execute()) {
        outputMessage("error", [["message", "Could not create log."]], false);
    }
}

if ($_SERVER['REQUEST_METHOD'] === "GET" && basename($_SERVER['SCRIPT_FILENAME']) == "logs.php" || ($_SERVER['REQUEST_METHOD'] === "POST" && (isset($_POST["export_logs"]) || isset($_POST["log_retention"])))) {
    // Check for session
    $username = "";
    if (!isset($_SESSION["username"])) {
        outputMessage("error", [["message", "You must be logged in in order to see this page."]], true);
    } else {
        $username = $_SESSION["username"];
    }

    if (!checkIfAdmin($username)) {
        outputMessage("error", [["message", "You do not have the permission to view this page."]], true);
    }

    // change log retention period
    if (isset($_POST["log_retention"])) {
        $log_retention = (int)$_POST["log_retention"];

        $change_sql = "UPDATE `config` SET `log_retention` = ?";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("s", $log_retention);
        if (!$change_stmt->execute()){
            outputMessage("error", [["message", "Could not update log retention period."]], true);
        }
        outputMessage("ok", [["message", "Successfully adjusted log retention rate."]], true);
    } else {
        // get all logs from database
        $logs_sql = "SELECT * FROM `logs`";
        $logs_stmt = $conn->prepare($logs_sql);
        $logs_stmt->execute();
        $logs_result = $logs_stmt->get_result();

        $logs = [];
        while ($log_row = $logs_result->fetch_assoc()) {
            $logs[] = [
                "log_date" => $log_row["log_date"],
                "log_data" => $log_row["log_data"]
            ];
        }

        // parse log retention period
        $retention_sql = "SELECT `log_retention` FROM `config`";
        $retention_stmt = $conn->prepare($retention_sql);
        if (!$retention_stmt->execute()) {
            outputMessage("error", [["message", "Could not execute log retention SQL."]], true);
        }
        $retention_result = $retention_stmt->get_result();
        $retention_period = $retention_result->fetch_assoc()["log_retention"];
        if (isset($_POST["export_logs"])) {
            $temp_dir = __DIR__ . "/temp/";
            if (!is_dir($temp_dir)) {
                mkdir($temp_dir, 0755, true);
            }

            // generate unique filename
            $random_filename = hash("sha256", uniqid((string) random_int(0, PHP_INT_MAX), true));
            $log_path = $temp_dir . $random_filename . ".log";

            $temp_export = fopen($log_path, "w");
            if (!$temp_export) {
                outputMessage("error", [["message", "Could not open/create file to export logs."]], true);
            }

            foreach ($logs as $log) {
                fwrite($temp_export, "[{$log['log_date']}] {$log['log_data']}" . PHP_EOL);
            }
            fclose($temp_export);

            // send the file for user to download
            header("Content-Type: text/plain; charset=utf-8");
            header("Content-Disposition: attachment; filename=\"" . $random_filename . ".log\"");
            header("Content-Length: " . filesize($log_path));
            header("Cache-Control: no-store, no-cache, must-revalidate");
            readfile($log_path);

            // after download delete log export
            unlink($log_path);
            exit();
        } else {
            outputMessage("ok", [["message", "Successfully fetched logs."], ["logs", $logs], ["log_retention", $retention_period]], true);
        }
    }
}