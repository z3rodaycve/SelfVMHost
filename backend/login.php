<?php
session_start();

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require 'misc/database.php';
require 'misc/misc.php';

if (!$_SESSION["username"]) {
    if (!isset($_POST["username"]) or !isset($_POST["password"])) {
        outputMessage("error", [["message", "Username/password is required to login."]], true);
    }

    $username = $_POST["username"];
    $password = $_POST["password"];

    // check if user exists in database
    $login_sql = "SELECT `password` FROM `accounts` WHERE `username` = ?";
    $login_stmt = $conn->prepare($login_sql);
    $login_stmt->bind_param("s", $username);
    $login_stmt->execute();
    $account_exists = $login_stmt->get_result();
    if ($account_exists->num_rows == 1) {
        $row = $account_exists->fetch_assoc();
        $hashed_password = $row["password"];

        if (password_verify($password, $hashed_password)) {
            $_SESSION["username"] = $username;
            outputMessage("ok", [["message", "Logged in"], ["username", $username]], false);

            // set last login date
            $current_date = date("Y-m-d H:i:s");

            $lastlogin_sql = "UPDATE `accounts` SET `lastlogin_date` = ? WHERE `username` = ?";
            $lastlogin_stmt = $conn->prepare($lastlogin_sql);
            $lastlogin_stmt->bind_param("ss", $current_date, $username);
            $lastlogin_stmt->execute();
        } else {
            outputMessage("error", [["message", "Username or password does not match. Please try again."]], true);
        }
    } else {
        outputMessage("error", [["message", "Username or password does not match. Please try again."]], true);
    }
} else {
    // check if user email is confirmed
    $check_sql = "SELECT `email_verified`, `role` FROM `accounts` WHERE `username` = ?";
    $check_stmt = $conn->prepare($check_sql);
    $check_stmt->bind_param("s", $_SESSION["username"]);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();

    if ($check_result->num_rows == 1) {
        $row = $check_result->fetch_assoc();
        if ($row["role"] == "banned"){
            outputMessage("error", [["username", $_SESSION["username"]], ["message", "Your account is banned."], ["banned", true]], true);
        } else if ($row["email_verified"] == 1) {
            outputMessage("ok", [["username", $_SESSION["username"]]], true);
        } else if ($row["email_verified"] == 0) {
            outputMessage("error", [["message", "Please verify your email to continue."], ["username", $_SESSION["username"]]], true);
        }
    }
}
