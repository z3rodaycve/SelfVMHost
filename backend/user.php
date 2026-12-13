<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once 'proxmox/config.php';
if ($_SERVER['REQUEST_METHOD'] === "POST" && isset($_POST["get_brand"])) {
    $public_config = getDBConfig();
    outputMessage("ok", [["brand_name", $public_config["brand_name"]], ["brand_logo", $public_config["brand_logo"]]], true);
}

require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'misc/emailer.php';
require_once 'services/services_overview.php';
require_once 'proxmox/assign_resources.php';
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

$db_config = getDBConfig();
$domain =  boolval($db_config["panel_https"]) == true ? "https://{$db_config['panel_url']}/" : "http://{$db_config['panel_url']}/";

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    // Change password
    if (isset($_POST["new_password"]) && isset($_POST["current_password"])) {
        $current_password = $_POST["current_password"];
        $new_password = password_hash($_POST["new_password"], PASSWORD_BCRYPT);

        // password check
        $change_sql = "SELECT `password` FROM `accounts` WHERE `username` = ?";
        $change_stmt = $conn->prepare($change_sql);
        $change_stmt->bind_param("s", $username);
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
        $old_username = $username;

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
        $passcheck_stmt->bind_param("s", $username);
        $passcheck_stmt->execute();
        $passcheck_result = $passcheck_stmt->get_result();
        if ($passcheck_result->num_rows == 1) {
            $row = $passcheck_result->fetch_assoc();
            if (password_verify($current_password, $row["password"])) {
                // change email
                $verification_hash = generateEmailHash($new_email);

                $changemail_sql = "UPDATE `accounts` SET `email` = ?, `email_hash` = ?, `email_verified` = 0 WHERE `username` = ?";
                $changemail_stmt = $conn->prepare($changemail_sql);
                $changemail_stmt->bind_param("sss", $new_email, $verification_hash, $username);
                if ($changemail_stmt->execute()) {
                    $data = [
                        "email_hash" => $verification_hash,
                        "username" => $username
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
        $updatecloudflare_stmt->bind_param("ss", $cloudflare_api, $username);
        if ($updatecloudflare_stmt->execute()) {
            outputMessage("ok", [["message", "Successfully updated Cloudflare API key."]], true);
        } else {
            outputMessage("error", [["message", "Failed to update email. Please contact administrator."]], true);
        }
    } else if (isset($_POST["check_admin"])) {
        // Since this request runs everytime on a new page, we fetch custom brand configuration
        $db_brand_name = $db_config["brand_name"];
        $db_brand_logo = $db_config["brand_logo"];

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
                outputMessage("ok", [["admin", true], ["brand_name", $db_brand_name], ["brand_logo", $db_brand_logo]], true);
            }
        } else {
            outputMessage("ok", [["admin", false], ["brand_logo", $db_brand_logo], ["brand_name", $db_brand_name]], true);
        }
    } else if (isset($_POST["ssh_pubkey"])) {
        $ssh_pubkey = $_POST["ssh_pubkey"];

        if ($ssh_pubkey == "fetch") {
            // fetch all ssh public keys saved by user
            $fetch_sql = "SELECT `ssh_keys` FROM `accounts` WHERE `username` = ?";
            $fetch_stmt = $conn->prepare($fetch_sql);
            $fetch_stmt->bind_param("s", $username);
            $fetch_stmt->execute();
            if ($fetch_result = $fetch_stmt->get_result()) {
                $row = $fetch_result->fetch_assoc();

                $ssh_keys = json_decode($row["ssh_keys"], true);
                if (is_array($ssh_keys)) {
                    $all_sshkeys = implode("\n", $ssh_keys);
                } else {
                    $all_sshkeys = $ssh_keys;
                }
                outputMessage("ok", [["message", "Successfully fetched all user SSH public keys."], ["ssh_pubkeys", $all_sshkeys]], true);
            }
        } else {
            // get all services by user
            $services = fetch_overview();

            // change the ssh key in all virtual machines
            $api = getUserToken($username);
            $api_token_id = $api[0];
            $api_token_value = $api[1];

            foreach ($services[1][1] as $vm) {
                $service_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `virtual_machines` WHERE `uuid` = ? AND `owner` = ?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("ss", $vm["uuid"], $username);
                $service_stmt->execute();
                if (!$service_result = $service_stmt->get_result()) {
                    outputMessage("error", [["message", "Could not retrieve information about the service with the provided UUID. Do you have permission/s to access this service?"]], true);
                } else {
                    while ($service_row = $service_result->fetch_assoc()) {
                        updateSSHKeys($service_row["proxmox_node"], $api_token_id, $api_token_value, $username, $service_row["proxmox_vmid"], $ssh_pubkey);
                    }
                }
            }

            // update ssh public keys
            $ssh_pubkey = array_values(array_filter(array_map("trim", preg_split("/\r\n|\r|\n/", $ssh_pubkey))));
            $ssh_pubkey_json = json_encode($ssh_pubkey);

            $updatessh_sql = "UPDATE `accounts` SET `ssh_keys` = ? WHERE `username` = ?";
            $updatessh_stmt = $conn->prepare($updatessh_sql);
            $updatessh_stmt->bind_param("ss", $ssh_pubkey_json, $username);
            if ($updatessh_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully updated SSH Public Keys."]], true);
            } else {
                outputMessage("error", [["message", "Failed to update SSH Public Keys. Please contact the administrator."]], true);
            }
        }
    } else if (isset($_POST["twofactor"])) {
        if ($_POST["twofactor"] == "enable") {
            // generate new TOTP secret for a user
            $secret = hash_contents(totp_new_secret($username));

            $enable_sql = "UPDATE `accounts` SET `2FA` = ? WHERE `username` = ?";
            $enable_stmt = $conn->prepare($enable_sql);
            $enable_stmt->bind_param("ss", $secret, $username);
            if ($enable_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully enabled 2FA on account - '{$username}'."], ["secret", dehash_contents($secret)]], true);
            } else {
                outputMessage("error", [["message", "Failed to enable 2FA on your account. Please try again later"]], true);
            }
        } else if ($_POST["twofactor"] == "disable") {
            $disable_sql = "UPDATE `accounts` SET `2FA` = '' WHERE `username` = ?";
            $disable_stmt = $conn->prepare($disable_sql);
            $disable_stmt->bind_param("s", $username);
            if ($disable_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully disabled 2FA on account - '{$username}'."]], true);
            } else {
                outputMessage("error", [["message", "Failed to disable 2FA on your account. Please try again later"]], true);
            }
        } else if ($_POST["twofactor"] == "check") {
            $check2fa_sql = "SELECT `2FA`, `email`, `login_history` FROM `accounts` WHERE `username` = ?";
            $check2fa_stmt = $conn->prepare($check2fa_sql);
            $check2fa_stmt->bind_param("s", $username);
            $check2fa_stmt->execute();
            $check2fa_result = $check2fa_stmt->get_result();
            if ($check2fa_result->num_rows == 1) {
                $row = $check2fa_result->fetch_assoc();
                if ($row["2FA"] != "") {
                    outputMessage("ok", [["twofactor", true], ["email", $row["email"]], ["login_history", $row["login_history"]]], true);
                } else {
                    outputMessage("ok", [["twofactor", false], ["email", $row["email"]], ["login_history", $row["login_history"]]], true);
                }
            }
        }
    } else if (isset($_POST["test_email"])) {
        if (checkIfAdmin($username)) {
            // get current user email address
            $getemail_sql = "SELECT `email` FROM `accounts` WHERE `username` = ?";
            $getemail_stmt = $conn->prepare($getemail_sql);
            $getemail_stmt->bind_param("s", $username);
            $getemail_stmt->execute();
            $getemail_result = $getemail_stmt->get_result();
            if ($getemail_result->num_rows == 1) {
                $row = $getemail_result->fetch_assoc();
                send_email("test_email", $row["email"], ["username" => $username, "domain" => $domain]);
                outputMessage("ok", [["message", "An email has been sent to your registered email address. Please also check your SPAM folder."]], true);
            }
        } else {
            outputMessage("error", [["message", "You do not have the permission to view this page"]], true);
        }
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}