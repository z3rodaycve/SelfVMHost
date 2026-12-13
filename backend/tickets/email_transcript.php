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
require_once '../misc/emailer.php';

// Check for session
$username = "";
if (!isset($_SESSION["username"])) {
    outputMessage("error", [["message", "You must be logged in in order to see this page."]], true);
} else {
    $username = $_SESSION["username"];
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["id"])){
        outputMessage("error", [["message", "Ticket ID is required to continue."]], true);
    }
    $ticket_id = $_POST["id"];
    $is_admin = checkIfAdmin($username);

    if ($is_admin){
        $ticket_sql = "SELECT * FROM `tickets` WHERE `id` = ?";
        $ticket_stmt = $conn->prepare($ticket_sql);
        $ticket_stmt->bind_param("i", $ticket_id);
    } else {
        $ticket_sql = "SELECT * FROM `tickets` WHERE `id` = ? AND `owner` = ?";
        $ticket_stmt = $conn->prepare($ticket_sql);
        $ticket_stmt->bind_param("is", $ticket_id, $username);
    }

    $ticket_stmt->execute();
    $ticket_result = $ticket_stmt->get_result();
    $ticket_row = $ticket_result->fetch_assoc();
    if (!$ticket_row){
        outputMessage("error", [["message", "Could not find the ticket specified. Please try again later."]], true);
    }

    $ticket_data = [
        "id" => $ticket_row["id"],
        "subject" => $ticket_row["subject"],
        "affected_service" => $ticket_row["affected_service"],
        "ticket_replies" => json_decode($ticket_row["ticket_replies"]),
        "more_info" => $ticket_row["more_info"],
        "owner" => $ticket_row["owner"],
        "open_date" => $ticket_row["open_date"]
    ];

    // parse user email address
    $user_sql = "SELECT `email` FROM `accounts` WHERE `username` = ?";
    $user_stmt = $conn->prepare($user_sql);
    $user_stmt->bind_param("s", $ticket_row["owner"]);
    if (!$user_stmt->execute()){
        outputMessage("error", [["message", "Could not parse user email address."]], true);
    }
    $user_email = $user_stmt->get_result()->fetch_assoc()["email"];

    // send email
    if (send_email("ticket_transcript", $user_email, $ticket_data)) {
        outputMessage("ok", [["message", "Successfully sent email transcript to ticket owner."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
?>