<?php
// if (!defined('is_backend')) {
//     die('Direct access is not permitted.');
// }

require __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';

$hostname = "10.0.10.22";

function getHost()
{
    global $hostname;
    return $hostname;
}

function privilegeLogin()
{
    return $proxmox_admin = [
        'hostname' => getHost(),
        'username' => 'selfvmhost_backend',
        'realm' => 'pve',
        'token_name' => 'backend',
        'token_value' => 'be14b256-d629-4fa9-b034-a712355515d1'
    ];
}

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
        $api_token_value = $api_row["proxmox_api"];
        return [$api_token_id, $api_token_value];
    } else {
        outputMessage("error", [["message", "Could not find user with given username. Please try re-logging."], ["username", $username]], true);
    }
}

function getDBConfig(){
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

function generateUUID(){
    $uuid = uuid_create(UUID_TYPE_RANDOM);
    return $uuid;
}