<?php
session_start();

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require 'misc/database.php';
require 'misc/misc.php';

// Check for session
$username = "";
if (!isset($_SESSION["username"])) {
    outputMessage("error", [["message", "You must be logged in in order to see this page."]], true);
} else {
    $username = $_SESSION["username"];
}

// Log out
if (isset($_GET["logout"])) {
    session_destroy();
    header('Location: /');
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    // Change password
    if (isset($_POST["new_password"]) && isset($_POST["current_password"])) {
        $current_password = $_POST["current_password"];
        $new_password = password_hash($_POST["new_password"], PASSWORD_BCRYPT);

        // password check
        $change_sql = "SELECT `password` FROM `accounts` WHERE `username` = ?";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("s", $_SESSION["username"]);
        $change_stmt->execute();
        $change_result = $change_stmt->get_result();
        if ($change_result->num_rows == 1) {
            $row = $change_result->fetch_assoc();
            if (password_verify($current_password, $row["password"])) {

                // change password to new password
                $pass_sql = "UPDATE `accounts` SET `password` = ? WHERE `username` = ?";
                $pass_stmt = $conn->prepare($pass_sql);
                $pass_stmt->bind_param("ss", $new_password, $username);
                if ($pass_stmt->execute()) {
                    outputMessage("ok", [["message", "Sucessfully changed user password."]], true);
                } else {
                    outputMessage("error", [["message", "Could not change user password. Please try again later."]], true);
                }
            } else {
                outputMessage("error", [["message", "The entered current password does not match the one on account. Please try again later."]], true);
            }
        } else {
            outputMessage("error", [["message", "Could not find account with current logged user."]], true);
        }
    } else if (isset($_POST["new_username"])) {
        // Change username
        $new_username = $_POST["new_username"];
        $old_username = $_SESSION["username"];

        // check if user with provided username exists
        $check_sql = "SELECT `registry_date` FROM `accounts` WHERE `username` = ?";
        $check_stmt = $conn->prepare($check_sql);
        $check_stmt->bind_param("s", $new_username);
        $check_stmt->execute();
        $check_result = $check_stmt->get_result();
        if ($check_result->num_rows == 0) {
            // update username in accounts table
            $accounts_sql = "UPDATE `accounts` SET `username` = ? WHERE `username` = ?";
            $accounts_stmt = $conn->prepare($accounts_sql);
            $accounts_stmt->bind_param("ss", $new_username, $old_username);
            if ($accounts_stmt->execute()) {
                // update username is user services
                $services_sql = "UPDATE `services` SET `owner` = ? WHERE `owner` = ?";
                $services_stmt = $conn->prepare($services_sql);
                $services_stmt->bind_param("ss", $new_username, $old_username);
                if ($services_stmt->execute()) {
                    $_SESSION["username"] = $new_username;
                    outputMessage("ok", [["message", "Successfully updated username!"]], true);
                } else {
                    outputMessage("error", [["message", "Failed to update username in services. Please contact administrator."]], true);
                }
            } else {
                outputMessage("error", [["message", "Failed to update username."]], true);
            }
        } else {
            outputMessage("error", [["message", "User with entered username already exists."]], true);
        }
    } else if (isset($_POST["check_admin"])) {
        if (checkIfAdmin($username)) {
            outputMessage("ok", [["admin", true]], true);
        } else {
            outputMessage("error", [["message", "You do not have the permission to view this page."]], true);
        }
    } else {
        outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
    }
}
