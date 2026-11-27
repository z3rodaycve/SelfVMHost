<?php

if (PHP_SAPI !== "cli") {
    http_response_code(404);
    exit();
}

require_once __DIR__ . '/../misc/database.php';
require_once 'logs.php';

// get log retention period
$log_retention_sql = "SELECT `log_retention` FROM `config`";
$log_retention_stmt = $conn->prepare($log_retention_sql);

if (!$log_retention_stmt->execute()) {
    outputMessage("error", [["message", "Could not fetch log retention period from config."]], true);
}
$log_retention_result = $log_retention_stmt->get_result();
$log_retention_period = (int)$log_retention_result->fetch_assoc()["log_retention"];

$oldest_possible_log = date("Y-m-d H:i:s", strtotime("-{$log_retention_period} hours"));

// delete all logs older than the oldest possible date
$log_delete_sql = "DELETE FROM `logs` WHERE `log_date` < ?";
$log_delete_stmt = $conn->prepare($log_delete_sql);
$log_delete_stmt->bind_param("s", $oldest_possible_log);
if (!$log_delete_stmt->execute()) {
    outputMessage("error", [["message", "Could not delete old logs."]], true);
} else {
    createLog("Successfully cleared logs (current log retention: {$log_retention_period} hours).");
}

exit(0);