<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require 'config.php';

use Proxmox\Request;
use Proxmox\Access;

function create_user($username, $email){
    $pve_username = "{$username}@pve";
    $current_date = date("Y-m-d H:i:s");
    $password = bin2hex(openssl_random_pseudo_bytes(16)); // random password for the proxmox user

    Request::Login(privilegeLogin());
    $access = new Access();

    // create a read-only proxmox user
    $user_data = [
        "userid" => $pve_username,
        "comment" => "[SelfVMHost] Registered on {$current_date}, email: {$email}",
        "password" => $password,
    ];
    $access->createUser($user_data);

    // then create API key for this user
    $api_data = [
        "comment" => "[SelfVMHost] API registered on {$current_date}",
        "privsep" => 0,
    ];
    $api_token = $access->createUserToken($pve_username, "hostcustomer_{$username}", $api_data);

    $api_token_id = $api_token->data->{'full-tokenid'};
    $api_token_value = $api_token->data->value;

    return [$api_token_id, $api_token_value];
}
?>