<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require 'config.php';

use Proxmox\Request;
use Proxmox\Access;

function create_user($username, $email)
{
    $pve_username = "{$username}@pve";
    $current_date = date("Y-m-d H:i:s");
    $password = bin2hex(openssl_random_pseudo_bytes(16)); // random password for the proxmox user

    Request::Login(privilegeLogin());
    $access = new Access();

    $db_config = getDBConfig();
    $proxmox_token_prefix = $db_config['proxmox_token_prefix'];
    $brand_name = $db_config['brand_name'];

    // create a read-only proxmox user
    $user_data = [
        "userid" => $pve_username,
        "comment" => "[{$brand_name}] Registered on {$current_date}, email: {$email}",
        "password" => $password,
    ];
    $access->createUser($user_data);

    // then create API key for this user
    $api_data = [
        "comment" => "[{$brand_name}] API registered on {$current_date}",
        "privsep" => 0,
    ];

    $api_token = $access->createUserToken($pve_username, "{$proxmox_token_prefix}_{$username}", $api_data);
    $api_token_id = explode('!', $api_token->data->{'full-tokenid'})[1];
    $api_token_value = $api_token->data->value;

    return [$api_token_id, $api_token_value];
}

function delete_user($username)
{
    $pve_username = "{$username}@pve";
    $current_date = date("Y-m-d H:i:s");
    $password = bin2hex(openssl_random_pseudo_bytes(16)); // random password for the proxmox user

    Request::Login(privilegeLogin());
    $access = new Access();

    $delete_status = $access->deleteUser($pve_username);
    return $delete_status;
}
