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
    if (!isset($_POST["message"]) || !isset($_POST["id"]) || strlen(trim($_POST["message"])) < 1) {
        outputMessage("error", [["message", "A message and ticket ID is required in order to post a reply to ticket."]], true);
    }

    $ticket_id = $_POST["id"];
    $message = $_POST["message"];
    $date = date("Y-m-d H:i:s");
    $is_admin = checkIfAdmin($username);

    $reply_data = [
        "message" => $message,
        "owner" => $is_admin ? "{$username} (Support)" : $username,
        "date" => $date,
    ];

    $reply_json = json_encode($reply_data);

    // parse old replies
    $old_replies = [];
    if ($is_admin) {
        $old_replies_sql = "SELECT `ticket_replies`, `status` FROM `tickets` WHERE `id`= ?";
        $old_replies_stmt = $conn->prepare($old_replies_sql);
        $old_replies_stmt->bind_param("i", $ticket_id);
    } else {
        $old_replies_sql = "SELECT `ticket_replies`, `status` FROM `tickets` WHERE `id` = ? AND `owner` = ?";
        $old_replies_stmt = $conn->prepare($old_replies_sql);
        $old_replies_stmt->bind_param("is", $ticket_id, $username);
    }
    $old_replies_stmt->execute();
    $old_replies_result = $old_replies_stmt->get_result();
    $ticket_row = $old_replies_result->fetch_assoc();
    if (!$ticket_row) {
        outputMessage("error", [["message", "Could not find ticket with ID #{$ticket_id}. Please try again later."]], true);
    }

    // return error if the ticket is closed
    if ($ticket_row["status"] == "closed"){
        outputMessage("error", [["message", "You can't reply to a closed ticket."]], true);
    }

    $old_replies = json_decode($ticket_row["ticket_replies"], true);
    if (!is_array($old_replies)) {
        $old_replies = [];
    }

    // add new reply to the replies
    array_push($old_replies, $reply_data);
    $reply_json = json_encode($old_replies);

    // update sql
    if ($is_admin) {
        $update_sql = "UPDATE `tickets` SET `ticket_replies` = ?, `status` = 'replied' WHERE `id` = ?";
    } else {
        $update_sql = "UPDATE `tickets` SET `ticket_replies` = ?, `status` = 'customer-replied' WHERE `id` = ? AND `owner` = ?";
    }
    $update_stmt = $conn->prepare($update_sql);
    if ($is_admin) {
        $update_stmt->bind_param("si", $reply_json, $ticket_id);
    } else {
        $update_stmt->bind_param("sis", $reply_json, $ticket_id, $username);
    }
    if ($update_stmt->execute()) {
        outputMessage("ok", [["message", "Successfully replied to ticket #{$ticket_id}."]], true);
    } else {
        outputMessage("error", [["message", "Could not reply to the ticket. Please try again later."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}