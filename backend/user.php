<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'misc/emailer.php';
require 'twofactor.php';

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
    } else if (isset($_POST["new_email"]) && isset($_POST["current_password"])) {
        $new_email = $_POST["new_email"];
        $current_password = $_POST["current_password"];

        // password check
        $passcheck_sql = "SELECT `password` FROM `accounts` WHERE `username` = ?";
        $passcheck_stmt = $conn->prepare($passcheck_sql);
        $passcheck_stmt->bind_param("s", $_SESSION["username"]);
        $passcheck_stmt->execute();
        $passcheck_result = $passcheck_stmt->get_result();
        if ($passcheck_result->num_rows == 1) {
            $row = $passcheck_result->fetch_assoc();
            if (password_verify($current_password, $row["password"])) {
                // change email
                $changemail_sql = "UPDATE `accounts` SET `email` = ? WHERE `username` = ?";
                $changemail_stmt = $conn->prepare($changemail_sql);
                $changemail_stmt->bind_param("ss", $new_email, $_SESSION["username"]);
                if ($changemail_stmt->execute()) {
                    $verification_hash = generateEmailHash($new_email);
                    $data = [
                        "email_hash" => $verification_hash,
                        "username" => $_SESSION["username"]
                    ];
                    send_email("confirm_email", $new_email, $data);
                    outputMessage("ok", [["message", "Successfully updated email!"]], true);
                } else {
                    outputMessage("error", [["message", "Failed to update email. Please contact administrator."]], true);
                }
            } else {
                outputMessage("error", [["message", "The entered current password does not match the one on account. Please try again later."]], true);
            }
        }
    } else if (isset($_POST["cloudflare_api"])) {
        $cloudflare_api = $_POST["cloudflare_api"];

        // update cloudflare api
        $updatecloudflare_sql = "UPDATE `accounts` SET `cloudflare_apikey` = ? WHERE `username` = ?";
        $updatecloudflare_stmt = $conn->prepare($updatecloudflare_sql);
        $updatecloudflare_stmt->bind_param("ss", $cloudflare_api, $_SESSION["username"]);
        if ($updatecloudflare_stmt->execute()) {
            outputMessage("ok", [["message", "Successfully updated Cloudflare API key."]], true);
        } else {
            outputMessage("error", [["message", "Failed to update email. Please contact administrator."]], true);
        }
    } else if (isset($_POST["check_admin"])) {
        if (checkIfAdmin($username)) {

            if (isset($_POST["resetpass_user"])) {
                // Reset user password
                $reset_user = $_POST["resetpass_user"];

                // get user email
                $email_sql = "SELECT `email` FROM `accounts` WHERE `username` = ?";
                $email_stmt = $conn->prepare($email_sql);
                $email_stmt->bind_param("s", $reset_user);
                $email_stmt->execute();
                $email_result = $email_stmt->get_result();
                if ($email_result->num_rows == 1) {
                    $row = $email_result->fetch_assoc();

                    $temp_password = generateEmailHash($reset_user);
                    $temp_password_hash = password_hash($temp_password, PASSWORD_BCRYPT);

                    $reset_data = [
                        "temp_password" => $temp_password,
                        "username" => $reset_user
                    ];

                    // change password on user account
                    $changepass_sql = "UPDATE `accounts` SET `password` = ? WHERE `username` = ?";
                    $changepass_stmt = $conn->prepare($changepass_sql);
                    $changepass_stmt->bind_param("ss", $temp_password_hash, $reset_user);
                    $changepass_stmt->execute();

                    send_email("temp_password", $row["email"], $reset_data);
                    outputMessage("ok", [["message", "Successfully reseted user password."]], true);
                } else {
                    outputMessage("error", [["message", "Could not find account with the username."]], true);
                }
            } else if (isset($_POST["ban_user"])) {
                // Ban user
                $ban_user = $_POST["ban_user"];
                $ban_role = "banned";

                $banuser_sql = "UPDATE `accounts` SET `role` = ? WHERE `username` = ?";
                $banuser_stmt = $conn->prepare($banuser_sql);
                $banuser_stmt->bind_param("ss", $ban_role, $ban_user);
                $banuser_stmt->execute();

                outputMessage("ok", [["message", "Successfully banned user."]], true);
            } else if (isset($_POST["unban_user"])) {
                // Unban user
                $unban_user = $_POST["unban_user"];
                $unban_role = "customer";

                $unbanuser_sql = "UPDATE `accounts` SET `role` = ? WHERE `username` = ?";
                $unbanuser_stmt = $conn->prepare($unbanuser_sql);
                $unbanuser_stmt->bind_param("ss", $unban_role, $unban_user);
                $unbanuser_stmt->execute();

                outputMessage("ok", [["message", "Successfully unbanned user."]], true);
            } else {
                outputMessage("ok", [["admin", true]], true);
            }
        } else {
            outputMessage("error", [["message", "You do not have the permission to view this page."]], true);
        }
    } else if (isset($_POST["twofactor"])) {
        if ($_POST["twofactor"] == "enable") {
            // generate new TOTP secret for a user
            $secret = hash_contents(totp_new_secret($username));

            $enable_sql = "UPDATE `accounts` SET `2FA` = ? WHERE `username` = ?";
            $enable_stmt = $conn->prepare($enable_sql);
            $enable_stmt->bind_param("ss", $secret, $_SESSION["username"]);
            if ($enable_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully enabled 2FA on account - '{$username}'."], ["secret", dehash_contents($secret)]], true);
            } else {
                outputMessage("error", [["message", "Failed to enable 2FA on your account. Please try again later"]], true);
            }
        } else if ($_POST["twofactor"] == "disable") {
            $disable_sql = "UPDATE `accounts` SET `2FA` = '' WHERE `username` = ?";
            $disable_stmt = $conn->prepare($disable_sql);
            $disable_stmt->bind_param("s", $_SESSION["username"]);
            if ($disable_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully disabled 2FA on account - '{$username}'."]], true);
            } else {
                outputMessage("error", [["message", "Failed to disable 2FA on your account. Please try again later"]], true);
            }
        } else if ($_POST["twofactor"] == "check") {
            $check2fa_sql = "SELECT `2FA` FROM `accounts` WHERE `username` = ?";
            $check2fa_stmt = $conn->prepare($check2fa_sql);
            $check2fa_stmt->bind_param("s", $_SESSION["username"]);
            $check2fa_stmt->execute();
            $check2fa_result = $check2fa_stmt->get_result();
            if ($check2fa_result->num_rows == 1) {
                $row = $check2fa_result->fetch_assoc();
                if ($row["2FA"] != "") {
                    outputMessage("ok", [["twofactor", true]], true);
                } else {
                    outputMessage("ok", [["twofactor", false]], true);
                }
            }
        }
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
