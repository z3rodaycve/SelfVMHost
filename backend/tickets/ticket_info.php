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
    if (!isset($_POST["uid"])) {
        outputMessage("error", [["message", "UID parameter is required. Please try again."]], true);
    }

    if (checkIfAdmin($username)) {
        $ticket_sql = "SELECT * FROM `tickets` WHERE `id` = ?";
        $ticket_stmt = $conn->prepare($ticket_sql);
        $ticket_stmt->bind_param("s", $_POST["uid"]);
    } else {
        $ticket_sql = "SELECT * FROM `tickets` WHERE `id` = ? AND `owner` = ?";
        $ticket_stmt = $conn->prepare($ticket_sql);
        $ticket_stmt->bind_param("ss", $_POST["uid"], $username);
    }
    $ticket_stmt->execute();
    $ticket_result = $ticket_stmt->get_result();

    $ticket_data = [];
    if ($ticket_result->num_rows == 1) {
        $ticket_row = $ticket_result->fetch_assoc();

        $ticket_data[] = [
            "uid" => $ticket_row["id"],
            "subject" => $ticket_row["subject"],
            "affected_service" => $ticket_row["affected_service"],
            "more_info" => $ticket_row["more_info"],
            "ticket_replies" => $ticket_row["ticket_replies"],
            "status" => $ticket_row["status"],
            "owner" => $ticket_row["owner"],
            "open_date" => $ticket_row["open_date"]
        ];

        outputMessage("ok", [["message", "Successfully fetched information about ticket #{$ticket_row['id']}."], ["ticket", json_encode($ticket_data)]], true);
    } else {
        outputMessage("error", [["message", "Could not find ticket with the UID #{$_POST['uid']}."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}