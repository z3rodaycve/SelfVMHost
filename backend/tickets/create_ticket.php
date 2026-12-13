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

// Check for session
$username = "";
if (!isset($_SESSION["username"])) {
    outputMessage("error", [["message", "You must be logged in in order to see this page."]], true);
} else {
    $username = $_SESSION["username"];
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["subject"]) || !isset($_POST["more_info"])) {
        outputMessage("error", [["message", "One or more required parameters is missing (subject and ticket text). Please try again later"]], true);
    }

    $subject = $_POST["subject"];
    $more_info = $_POST["more_info"];
    $affected_service = isset($_POST["affected_service"]) ? $_POST["affected_service"] : "";

    // check if user can open ticket (if he did not exceed the ticket limit)
    $ticket_limit = 0;
    $check_sql = "SELECT `ticket_limit`, `enable_tickets` FROM `config`";
    $check_stmt = $conn->prepare($check_sql);

    if ($check_stmt->execute()) {
        $check_result = $check_stmt->get_result();
        $check_row = $check_result->fetch_assoc();
        $ticket_limit = $check_row["ticket_limit"];

        // return error if tickets are disabled by administrator
        $enable_tickets = boolval($check_row["enable_tickets"]);
        if (!$enable_tickets) {
            outputMessage("error", [["message", "Tickets are currently disabled by administrator. Please try again later."]], true);
        }
    } else {
        outputMessage("error", [["message", "Failed to connect to the database config. Please try again later."]], true);
    }

    $ticket_count = 0;
    $user_tickets_sql = "SELECT COUNT(*) AS `ticket_count` FROM `tickets` WHERE `owner` = ? AND `status` != 'closed'";
    $user_ticket_stmt = $conn->prepare($user_tickets_sql);
    $user_ticket_stmt->bind_param("s", $username);

    if (!$user_ticket_stmt->execute()) {
        outputMessage("error", [["message", "Failed to check your existing tickets. Please try again later."]], true);
    }

    $user_ticket_result = $user_ticket_stmt->get_result();
    $user_ticket_row = $user_ticket_result->fetch_assoc();
    
    $ticket_count = (int)$user_ticket_row["ticket_count"];

    // create new ticket
    if ($ticket_count < $ticket_limit) {
        $timestamp = date("Y-m-d H:i:s");
        $ticket_replies = "{}";
        $status = "opened";
        
        $new_ticketsql = "INSERT INTO `tickets` (`subject`, `affected_service`, `more_info`, `ticket_replies`, `status`, `owner`, `open_date`) VALUES (?, ?, ?, ?, ?, ?, ?)";
        $new_ticketstmt = $conn->prepare($new_ticketsql);
        $new_ticketstmt->bind_param("sssssss", $subject, $affected_service, $more_info, $ticket_replies, $status, $username, $timestamp);
        if ($new_ticketstmt->execute()) {
            $ticket_id = $conn->insert_id;
            outputMessage("ok", [["message", "Successfully opened a new ticket #{$ticket_id}."], ["ticket_id", $ticket_id]], true);
        } else {
            outputMessage("error", [["message", "Could not open a new ticket. Please try again later."]], true);
        }
    } else {
        outputMessage("error", [["message", "You can't open any more tickets. Please try again later."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}