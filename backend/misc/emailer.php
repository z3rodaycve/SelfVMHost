<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require_once __DIR__ . "/../proxmox/config.php";
require_once __DIR__ . "/../misc/misc.php";

$db_config = getDBConfig();

function send_email($email_type, $recipient, $data)
{
    global $db_config;
    $api_token = $db_config["mailtrap_api"];
    $payload = [];

    if ($email_type == "temp_password") {
        $temp_password = $data["temp_password"];

        $payload = [
            'from' => [
                'email' => $db_config["mailtrap_sender"],
                'name'  => 'SelfVMHost',
            ],
            'to' => [
                [
                    'email' => $recipient,
                ],
            ],
            'subject'  => "SelfVMHost: Temporary password for your account",
            'text'     => "Your account is ready!\nHere is your new temporary password: {$temp_password}"
        ];
    } else if ($email_type == "confirm_email") {
        $email_hash = $data["email_hash"];

        $payload = [
            'from' => [
                'email' => $db_config["mailtrap_sender"],
                'name'  => 'SelfVMHost',
            ],
            'to' => [
                [
                    'email' => $recipient,
                ],
            ],
            'subject'  => "SelfVMHost: Confirm your email",
            'text'     => "Hello!\nTo make your account active confirm your email.\nOpen this link in your browser: http://localhost/selfvmhost/backend/register.php?verify_email={$email_hash}"
        ];
    }

    $ch = curl_init("https://send.api.mailtrap.io/api/send");
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . $api_token,
            'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS     => json_encode($payload),
    ]);

    $response = curl_exec($ch);

    if (!$response) {
        outputMessage("error", [["message", "Error while trying to send a email - {$response}"]], true);
        echo 'cURL error: ' . curl_error($ch);
    }
}
