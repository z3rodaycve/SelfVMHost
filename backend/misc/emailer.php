<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require_once __DIR__ . "/../proxmox/config.php";
require_once __DIR__ . "/../misc/misc.php";
require_once __DIR__ . "/../misc/database.php";

$db_config = getDBConfig();

function send_email($email_type, $recipient, $data)
{
    global $db_config;
    $api_token = dehash_contents($db_config["mailtrap_api"]);
    $payload = [];

    if ($email_type == "temp_password") {
        $temp_password = $data["temp_password"];

        // html template
        $mail_template = file_get_contents(__DIR__ . "/../email_templates/account_register.html");
        $template_replace = [
            '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{temp_password}}' => htmlspecialchars($temp_password, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{url}}' => htmlspecialchars('http://localhost:5173/', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
        ];
        $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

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
            'html' => $mail_template,
            'text'     => "Your account is ready!\nHere is your new temporary password: {$temp_password}"
        ];
    } else if ($email_type == "confirm_email") {
        $email_hash = $data["email_hash"];

        // html template
        $mail_template = file_get_contents(__DIR__ . "/../email_templates/confirm_email.html");
        $template_replace = [
            '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{url}}' => htmlspecialchars("http://localhost:5173/register.php?verify_email={$email_hash}", ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
        ];
        $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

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
            'html' => $mail_template,
            'text'     => "Hello!\nTo make your account active confirm your email.\nOpen this link in your browser: http://localhost/selfvmhost/backend/register.php?verify_email={$email_hash}"
        ];
    } else if ($email_type == "new_service") {
        $service_type = $data["service_type"];
        $service_uuid = $data["service_uuid"];

        $url = 'http://localhost:5173/';
        $custom_start_msg = '';

        if ($service_type == "virtual_machines"){
            $url.="vm_overview/{$service_uuid}";
            $custom_start_msg = "Start your machine, enter your SSH private keys and use your VM using SSH or VNC";
        } else if ($service_type == "web_hosting"){
            $url.="webhost_overview/{$service_uuid}";
            $custom_start_msg = "Start your webhosting, create MySQL database and drop in your website source using WebFTP";
        }

        // html template
        $mail_template = file_get_contents(__DIR__ . "/../email_templates/new_service.html");
        $template_replace = [
            '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{url}}' => htmlspecialchars($url, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{service_type}}' => htmlspecialchars($service_type, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{custom_start_msg}}' => htmlspecialchars($custom_start_msg, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            '{{specs}}' => htmlspecialchars($data["specs"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
        ];

        $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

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
            'subject'  => "SelfVMHost: New Service #{$service_uuid}",
            'html' => $mail_template,
            'text'     => "Good news!\nYou've got assigned a new {{$service_type}} - {{$data['specs']}}.\nOpen this link in your browser: {$url}"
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
