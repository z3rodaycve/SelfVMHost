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

if ($_SERVER['REQUEST_METHOD'] == "GET") {
    if (checkIfAdmin($username)) {
        $all_tickets_sql = "SELECT * FROM `tickets`";
        $all_tickets_stmt = $conn->prepare($all_tickets_sql);
    } else {
        $all_tickets_sql = "SELECT * FROM `tickets` WHERE `owner` = ?";
        $all_tickets_stmt = $conn->prepare($all_tickets_sql);
        $all_tickets_stmt->bind_param("s", $username);
    }
    $all_tickets_stmt->execute();
    $all_tickets_result = $all_tickets_stmt->get_result();

    $opened_tickets = [];
    $closed_tickets = [];

    while ($ticket_row = $all_tickets_result->fetch_assoc()) {
        $status = "";
        switch ($ticket_row["status"]) {
            case "no_reply":
                $status = "No reply";
                break;

            case "closed":
                $status = "Closed";
                break;

            case "replied":
                $status = "Support replied";
                break;
            
            case "opened":
                $status = "Opened";
                break;
                
            default:
                $status = $ticket_row["status"];
                break;
        }

        if ($ticket_row["status"] != "closed") {
            $opened_tickets[] = [
                "id" => $ticket_row["id"],
                "subject" => $ticket_row["subject"],
                "affected_service" => $ticket_row["affected_service"],
                "more_info" => $ticket_row["more_info"],
                "ticket_replies" => $ticket_row["ticket_replies"],
                "status" => $status,
                "owner" => $ticket_row["owner"],
                "open_date" => $ticket_row["open_date"]
            ];
        } else {
            $closed_tickets[] = [
                "id" => $ticket_row["id"],
                "subject" => $ticket_row["subject"],
                "affected_service" => $ticket_row["affected_service"],
                "more_info" => $ticket_row["more_info"],
                "ticket_replies" => $ticket_row["ticket_replies"],
                "status" => $status,
                "owner" => $ticket_row["owner"],
                "open_date" => $ticket_row["open_date"]
            ];
        }
    }

    outputMessage("ok", [["message", "Successfully parsed tickets in ticket query."], ["opened_tickets", json_encode($opened_tickets)], ["closed_tickets", json_encode($closed_tickets)]], true);
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}