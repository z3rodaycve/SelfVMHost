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

    if (!isset($_POST["action"]) || !isset($_POST["id"])) {
        outputMessage("error", [["message", "Action/ID parameter is required to continue."]], true);
    }
    $action = $_POST["action"];
    $id = $_POST["id"];

    // Check if user is admin
    $is_admin = false;
    if (checkIfAdmin($username)) {
        $is_admin = true;
    }

    if ($action == "close") {
        $close_ticket_sql = "UPDATE `tickets` SET `status` = 'closed' WHERE `id` = ?" . ($is_admin ? "" : " AND `owner` = ? AND `status` <> 'closed'");
        $close_ticket_stmt = $conn->prepare($close_ticket_sql);
        if ($is_admin) {
            $close_ticket_stmt->bind_param("i", $id);
        } else {
            $close_ticket_stmt->bind_param("is", $id, $username);
        }
        if ($close_ticket_stmt->execute() && $close_ticket_stmt->affected_rows === 1) {
            outputMessage("ok", [["message", "Successfully closed ticket #{$id}."]], true);
        } else {
            outputMessage("error", [["message", "Could not close ticket #{$id}."]], true);
        }
    } else if ($action == "reopen" && $is_admin) {
        $open_ticket_stmt = $conn->prepare("UPDATE `tickets` SET `status` = 'opened' WHERE `id` = ?");
        $open_ticket_stmt->bind_param("i", $id);
        if ($open_ticket_stmt->execute() && $open_ticket_stmt->affected_rows === 1) {
            outputMessage("ok", [["message", "Successfully re-opened ticket #{$id}."]], true);
        } else {
            outputMessage("error", [["message", "Could not re-opene ticket #{$id}."]], true);
        }
    } else if ($action == "delete" && $is_admin) {
        $delete_ticket_sql = "DELETE FROM `tickets` WHERE `id` = ?";
        $delete_ticket_stmt = $conn->prepare($delete_ticket_sql);
        $delete_ticket_stmt->bind_param("i", $id);
        if ($delete_ticket_stmt->execute()) {
            outputMessage("ok", [["message", "Successfully deleted ticket #{$id}."]], true);
        } else {
            outputMessage("error", [["message", "Could not delete ticket #{$id}."]], true);
        }
    } else {
        outputMessage("error", [["message", "Unknown action type. Please try again later."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}