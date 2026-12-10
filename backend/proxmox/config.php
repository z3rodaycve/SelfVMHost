<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';

$GLOBALS['hostname'] = PROXMOX_HOST;

if (!function_exists('getHost')) {
    function getHost()
    {
        return $GLOBALS['hostname'];
    }
}

if (!function_exists('privilegeLogin')) {
    function privilegeLogin()
    {
        return $proxmox_admin = [
            'hostname' => getHost(),
            'username' => PROXMOX_USER,
            'realm' => 'pve',
            'token_name' => PROXMOX_TOKEN,
            'token_value' => PROXMOX_TOKEN_VALUE
        ];
    }
}

if (!function_exists('getUserToken')) {
    function getUserToken($username)
    {
        global $conn;

        // parse user api token
        $api_sql = "SELECT `proxmox_tokenid`, `proxmox_api` FROM `accounts` WHERE `username` = ?";
        $api_stmt = $conn->prepare($api_sql);
        $api_stmt->bind_param("s", $username);
        $api_stmt->execute();
        $api_result = $api_stmt->get_result();
        if ($api_result->num_rows == 1) {
            $api_row = $api_result->fetch_assoc();
            $api_token_id = $api_row["proxmox_tokenid"];
            $api_token_value = dehash_contents($api_row["proxmox_api"]);
            return [$api_token_id, $api_token_value];
        } else {
            outputMessage("error", [["message", "Could not find user with given username. Please try re-logging."], ["username", $username]], true);
        }
    }
}

if (!function_exists('getDBConfig')) {
    function getDBConfig()
    {
        global $conn;

        $config_sql = "SELECT * FROM `config`";
        $config_stmt = $conn->prepare($config_sql);
        $config_stmt->execute();
        $config_result = $config_stmt->get_result();

        if ($config_result->num_rows == 1) {
            $config_row = $config_result->fetch_assoc();
            return $config_row;
        } else {
            outputMessage("error", [["message", "Failed to connect to the database config. Please try again later."]], true);
        }
    }
}

if (!function_exists('generateUUID')) {
    function generateUUID()
    {
        $uuid = uuid_create(UUID_TYPE_RANDOM);
        return $uuid;
    }
}

if (!function_exists('whois')) {
    function whois($domain)
    {
        $db_config = getDBConfig();
        $whois_api = dehash_contents($db_config["whois_api"]);
        $url = "https://api.who.is/v1/whois/{$domain}";

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer " . trim($whois_api), "Accept: application/json"]);

        $response = curl_exec($ch);
        return $response;
    }
}