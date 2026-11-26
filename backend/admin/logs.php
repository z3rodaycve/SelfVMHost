<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';


// create log
function createLog($log_data){
    global $conn;

    $current_date = date("Y-m-d H:i:s");

    $create_log_sql = "INSERT INTO `logs` (`log_date`, `log_data`) VALUES (?, ?)";
    $create_log_stmt = $conn->prepare($create_log_sql);
    $create_log_stmt->bind_param("ss", $current_date, $log_data);
    if (!$create_log_stmt->execute()){
        outputMessage("error", [["message", "Could not create log."]], false);
    }
}

if ($_SERVER['REQUEST_METHOD'] == "GET") {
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

    // get all logs from database
    $logs_sql = "SELECT * FROM `logs`";
    $logs_stmt = $conn->prepare($logs_sql);
    $logs_stmt->execute();
    $logs_result = $logs_stmt->get_result();

    $logs = [];
    while ($log_row = $logs_result->fetch_assoc()){
        $logs[] = [
            "log_date" => $log_row["log_date"],
            "log_data" => $log_row["log_data"]
        ];
    }
    outputMessage("ok", [["message", "Successfully fetched logs."], ["logs", $logs]], true);
}