<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'misc/emailer.php';
require_once 'proxmox/users.php';
require_once 'proxmox/config.php';
require_once 'admin/logs.php';

$db_config = getDBConfig();
$domain =  boolval($db_config["panel_https"]) == true ? "https://{$db_config['panel_url']}/" : "http://{$db_config['panel_url']}/";

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $is_admin = isset($_SESSION["username"]) && checkIfAdmin($_SESSION["username"]);
    if (!isset($_SESSION["username"]) || $is_admin) {
        if (isset($_SESSION["username"]) && !$is_admin) {
            outputMessage("error", [["message", "Only administrators can create accounts while logged in."]], true);
        }
        $temp_create = false;

        if (isset($_POST["tempcreate"]) && $_POST["tempcreate"] == 1) {
            $temp_create = true;
            if (!$is_admin) {
                outputMessage("error", [["message", "Only administrators can create temporary accounts."]], true);
            }
            if (!isset($_POST["username"]) or !isset($_POST["email"])) {
                outputMessage("error", [["message", "Username and email are required for temporary account creation."]], true);
            }
        } else {
            if (!isset($_POST["username"]) or !isset($_POST["password"]) or !isset($_POST["email"])) {
                outputMessage("error", [["message", "Username/email/password is required to register a new account."]], true);
            }
        }

        $username = $_POST["username"];
        $email = $_POST["email"];
        $password_hash = "";
        if (!$temp_create) {
            $password_hash = password_hash($_POST["password"], PASSWORD_BCRYPT);
        }

        // check if chosen username exists in database
        $usercheck_sql = "SELECT `registry_date` FROM `accounts` WHERE `username` = ?";
        $check_stmt = $conn->prepare($usercheck_sql);
        $check_stmt->bind_param("s", $username);
        $check_stmt->execute();
        $account_exists = $check_stmt->get_result();
        if ($account_exists->num_rows > 0) {
            outputMessage("error", [["message", "Account with that username already exists."]], true);
        } else {
            $api = create_user($username, $email);
            $api_hashedkey = hash_contents($api[1]);

            $current_date = date("Y-m-d H:i:s");
            $email_verified = False;
            $verification_hash = generateEmailHash($email);
            $user_role = 'customer';
            $cloudflare_apikey = '';

            if ($temp_create) {
                $temp_password = generateEmailHash($username);
                $temp_password_hash = password_hash($temp_password, PASSWORD_BCRYPT);

                $data = [
                    "temp_password" => $temp_password,
                    "username" => $username,
                    "domain" => $domain
                ];
                send_email("temp_password", $email, $data);

                $create_sql = "INSERT INTO `accounts` (`username`, `password`, `email`, `email_hash`, `email_verified`, `2FA`, `role`, `proxmox_tokenid`, `proxmox_api`, `ssh_keys`, `cloudflare_apikey`, `registry_date`, `lastlogin_date`, `login_history`) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, '', ?, ?, ?, '')";
                $create_stmt = $conn->prepare($create_sql);
                $create_stmt->bind_param("sssssssssss", $username, $temp_password_hash, $email, $verification_hash, $email_verified, $user_role, $api[0], $api_hashedkey, $cloudflare_apikey, $current_date, $current_date);
                if ($create_stmt->execute()) {
                    // send a email with the verification link
                    $data = [
                        "email_hash" => $verification_hash,
                        "username" => $username,
                        "domain" => $domain
                    ];
                    send_email("confirm_email", $email, $data);
                    createLog("Account registered - {$username} ($email)");
                    outputMessage("ok", [["message", "Successfully registered a new account."]], true);
                }
            } else {
                $create_sql = "INSERT INTO `accounts` (`username`, `password`, `email`, `email_hash`, `email_verified`, `2FA`, `role`, `proxmox_tokenid`, `proxmox_api`, `ssh_keys`, `cloudflare_apikey`, `registry_date`, `lastlogin_date`, `login_history`) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, '', ?, ?, ?, '')";
                $create_stmt = $conn->prepare($create_sql);
                $create_stmt->bind_param("sssssssssss", $username, $password_hash, $email, $verification_hash, $email_verified, $user_role, $api[0], $api_hashedkey, $cloudflare_apikey, $current_date, $current_date);
                if ($create_stmt->execute()) {
                    // send a email with the verification link
                    $data = [
                        "email_hash" => $verification_hash,
                        "username" => $username,
                        "domain" => $domain
                    ];
                    send_email("confirm_email", $email, $data);
                    outputMessage("ok", [["message", "Successfully registered a new account."]], true);
                }
            }
        }
    } else {
        outputMessage("error", [["message", "User is already logged in."], ["username", $_SESSION["username"]]], true);
    }
} else if (isset($_GET["verify_email"])) {
    $verify_emailhash = $_GET["verify_email"];

    // check for user with supplied email
    $usercheck_sql = "SELECT `email_verified`, `username`, `email` FROM `accounts` WHERE `email_hash` = ?";
    $check_stmt = $conn->prepare($usercheck_sql);
    $check_stmt->bind_param("s", $verify_emailhash);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();
    if ($check_result->num_rows == 1) {
        $row = $check_result->fetch_assoc();
        if ($row["email_verified"] == 0) {
            $confirm_email = "UPDATE `accounts` SET `email_verified` = 1 WHERE `email_hash` = ?";
            $confirm_stmt = $conn->prepare($confirm_email);
            $confirm_stmt->bind_param("s", $verify_emailhash);
            if ($confirm_stmt->execute()) {
                header('Location: /');
            } else {
                outputMessage("error", [["message", "Could not confirm your email. Please try again."]], true);
            }
        } else {
            createLog("Email verified {$row['username']} ({$row['email']})");
            header('Location: /');
        }
    } else {
        outputMessage("error", [["message", "Email verification failed. Please try again."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
