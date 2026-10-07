<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require 'misc/database.php';
require 'misc/misc.php';
require 'proxmox/create_user.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!$_SESSION["username"]) {
        if (!isset($_POST["username"]) or !isset($_POST["password"])) {
            outputMessage("error", [["message", "Username/password is required to login."]], true);
        }

        $username = $_POST["username"];
        $password_hash = password_hash($_POST["password"], PASSWORD_BCRYPT);

        // check if chosen username exists in database
        $usercheck_sql = "SELECT `registry_date` FROM `accounts` WHERE `username` = ?";
        $check_stmt = $conn->prepare($usercheck_sql);
        $check_stmt->bind_param("s", $username);
        $check_stmt->execute();
        $account_exists = $check_stmt->get_result();
        if ($account_exists->num_rows > 0) {
            outputMessage("error", [["message", "Account with that username already exists."]], true);
        } else {
            $api = create_user($username);
            
            $current_date = date("Y-m-d H:i:s");
            $create_sql = "INSERT INTO `accounts` (`username`, `password`, `2FA`, `proxmox_tokenid`, `proxmox_api`, `registry_date`, `lastlogin_date`) VALUES (?, ?, '', ?, ?, ?, ?)";
            $create_stmt = $conn->prepare($create_sql);
            $create_stmt->bind_param("ssssss", $username, $password_hash, $api[0], $api[1], $current_date, $current_date);
            if ($create_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully registered a new account."]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "User is already logged in."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
