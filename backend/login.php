<?php
session_start();

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require 'misc/database.php';
require 'misc/misc.php';
require 'twofactor.php';

if (!isset($_SESSION["username"]) and !isset($_SESSION["2fa_user"])) {
    if (!isset($_POST["username"]) or !isset($_POST["password"])) {
        outputMessage("error", [["message", "Username/password is required to login."]], true);
    }

    $username = $_POST["username"];
    $password = $_POST["password"];

    // check if user exists in database
    $login_sql = "SELECT `password`, `2FA` FROM `accounts` WHERE `username` = ?";
    $login_stmt = $conn->prepare($login_sql);
    $login_stmt->bind_param("s", $username);
    $login_stmt->execute();
    $account_exists = $login_stmt->get_result();
    if ($account_exists->num_rows == 1) {
        $row = $account_exists->fetch_assoc();
        $hashed_password = $row["password"];
        $two_factor = $row["2FA"];

        if (password_verify($password, $hashed_password)) {
            if ($two_factor != ""){
                $_SESSION["2fa_user"] = $username;
                header('Location: /two_factor');
                die();
            }
            $_SESSION["2fa"] = false;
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
} else if ($_POST["session_check"]){
    // check if user email is confirmed
    $check_sql = "SELECT `email_verified`, `role`, `2FA` FROM `accounts` WHERE `username` = ?";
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
        } else if ($row["2FA"] != ""){
            outputMessage("ok", [["username", $_SESSION["2fa_user"]]], true);
        }
    }
} else if ($_POST["twofactor"] && $_SESSION["2fa_user"]) {
    // parse user 2FA secret
    $parsesecret_sql = "SELECT `2FA` FROM `accounts` WHERE `username` = ?";
    $parsesecret_stmt = $conn->prepare($parsesecret_sql);
    $parsesecret_stmt->bind_param("s", $_SESSION["2fa_user"]);
    $parsesecret_stmt->execute();
    $parsesecret_result = $parsesecret_stmt->get_result();
    if ($parsesecret_result->num_rows == 1) {
        $row = $parsesecret_result->fetch_assoc();
        $twofactor_solution = totp_verify(dehash_contents($row["2FA"]), $_POST["twofactor"]);
        if ($twofactor_solution){
            $_SESSION["username"] = $_SESSION["2fa_user"];
            outputMessage("ok", [["message", "Logged in"], ["username", $_SESSION["username"]]], false);

            // set last login date
            $current_date = date("Y-m-d H:i:s");

            $lastlogin_sql = "UPDATE `accounts` SET `lastlogin_date` = ? WHERE `username` = ?";
            $lastlogin_stmt = $conn->prepare($lastlogin_sql);
            $lastlogin_stmt->bind_param("ss", $current_date, $_SESSION["username"]);
            $lastlogin_stmt->execute();
        } else {
            outputMessage("error", [["message", "Wrong 2FA verification code entered. Please try again."]], true);
        }
    }

} else {
    outputMessage("error", [["message", "You are already logged in."], ["username", $_SESSION["username"]]], true);
}
