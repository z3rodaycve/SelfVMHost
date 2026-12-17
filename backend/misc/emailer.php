<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . "/../proxmox/config.php";
require_once __DIR__ . "/../misc/misc.php";
require_once __DIR__ . "/../misc/database.php";

$db_config = getDBConfig();

function smtp($recipient, $mail_template, $subject, $altbody)
{
    global $db_config;

    $mail = new PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->isHTML(true);
        $mail->Timeout = 10;

        $mail->Host = $db_config["smtp_host"];
        $mail->Port = (int)$db_config["smtp_port"];
        $mail->SMTPAuth = true;
        $mail->Username = $db_config["smtp_username"];
        $mail->Password = dehash_contents($db_config["smtp_password"]);
        if ((int)$db_config["smtp_port"] == 465) {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        } else if ((int)$db_config["smtp_port"] == 587) {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        }

        $mail->setFrom($db_config["smtp_username"], $db_config["brand_name"]);
        $mail->addAddress($recipient);
        $mail->Subject = $subject;
        $mail->Body = $mail_template;
        $mail->AltBody = $altbody;
        $mail->send();
    } catch (Exception $e) {
        outputMessage("error", [["message", "Error while sending SMTP email - {$mail->ErrorInfo}"]], true);
        throw $e;
    }
}

function send_email($email_type, $recipient, $data)
{
    global $db_config;

    $use_mailtrap = $db_config["mailtrap_api"] != "" ? true : false;
    $use_mailtrap = false;
    $payload = [];


    // Email Templates
    switch ($email_type) {
        // Temporary password
        case "temp_password":
            $temp_password = $data["temp_password"];

            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/account_register.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{temp_password}}' => htmlspecialchars($temp_password, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{url}}' => htmlspecialchars($data["domain"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{domain}}' => htmlspecialchars($data["domain"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            ];
            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                // Mailtrap
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config['brand_name']}: Temporary password for your account",
                    'html' => $mail_template,
                    'text'     => "Your account is ready!\nHere is your new temporary password: {$temp_password}"
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config['brand_name']}: Temporary password for your account", "Your account is ready!\nHere is your new temporary password: {$temp_password}");
            }
            break;
        
        // Email confirmation
        case "confirm_email":
            $email_hash = $data["email_hash"];
            $domain = $data['domain'];

            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/confirm_email.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{url}}' => htmlspecialchars("{$data['domain']}/backend/register.php?verify_email={$email_hash}", ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{domain}}' => htmlspecialchars($data["domain"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            ];
            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                // Mailtrap
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config['brand_name']}: Confirm your email",
                    'html' => $mail_template,
                    'text'     => "Hello!\nTo make your account active confirm your email.\nOpen this link in your browser: {$domain}backend/register.php?verify_email={$email_hash}"
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config['brand_name']}: Confirm your email", "Hello!\nTo make your account active confirm your email.\nOpen this link in your browser: {$domain}backend/register.php?verify_email={$email_hash}");
            }
            break;
        
        // New service email
        case "new_service":
            $service_type = $data["service_type"];
            $service_uuid = $data["service_uuid"];
            $url = $data["url"];

            $custom_start_msg = '';
            if ($service_type == "Virtual Machine") {
                $custom_start_msg = "Start your machine, enter your SSH private keys and use your VM using SSH or VNC";
            } else if ($service_type == "Web Hosting") {
                $custom_start_msg = "Start your webhosting, create MySQL database and drop in your website source using WebFTP";
            }

            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/new_service.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{url}}' => htmlspecialchars($data["url"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{service_type}}' => htmlspecialchars($service_type, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{custom_start_msg}}' => htmlspecialchars($custom_start_msg, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{specs}}' => htmlspecialchars($data["specs"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{domain}}' => htmlspecialchars($data["domain"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            ];

            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config["brand_name"]}: New Service #{$service_uuid}",
                    'html' => $mail_template,
                    'text'     => "Good news!\nYou've got assigned a new {{$service_type}} - {{$data['specs']}}.\nOpen this link in your browser: {$url}"
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config["brand_name"]}: New Service #{$service_uuid}", "Good news!\nYou've got assigned a new {{$service_type}} - {{$data['specs']}}.\nOpen this link in your browser: {$url}");
            }
            break;
        
        // Test email to test out SMTP
        case "test_email":
            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/test_email.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{sent_from}}' => htmlspecialchars($_SERVER['HTTP_HOST'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{timestamp}}' => date("Y-m-d H:i:s"),
                '{{domain}}' => htmlspecialchars($data["domain"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            ];
            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                // Mailtrap
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config['brand_name']}: Test Email",
                    'html' => $mail_template,
                    'text'     => "If you received this email then your email configuration settings work perfectly."
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config['brand_name']}: Test Email", "If you received this email then your email configuration settings work perfectly.");
            }
            break;


        // Email with service FTP credentials
        case "ftp_password":
            $service_uuid = $data["service_uuid"];

            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/ftp_password.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($data["username"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{service_uuid}}' => $service_uuid,
                '{{ftp_password}}' => htmlspecialchars($data["ftp_password"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{ftp_user}}' => $data["ftp_user"]
            ];

            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config["brand_name"]}: FTP Access for #{$service_uuid}",
                    'html' => $mail_template,
                    'text'     => "Greetings!\nBelow are your FTP credentials for your new web-hosting service ({$service_uuid}).\nNever share this password."
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config["brand_name"]}: FTP Access for #{$service_uuid}", "Greetings!\nBelow are your FTP credentials for your new web-hosting service ({$service_uuid}).\nNever share this password.");
            }
            break;
        
        // Ticket transcript
        case "ticket_transcript":
            $ticket_id = $data["id"];
            $owner = $data["owner"];
            $subject = $data["subject"];
            $affected_service = $data["affected_service"];
            $ticket_body = $data["more_info"];
            $open_date = $data["open_date"];

            $replies_html = "";
            $replies = $data["ticket_replies"];
            if (is_array($replies) || is_object($replies)) {
                foreach ($replies as $reply) {
                    $reply_owner = $reply->owner;
                    $reply_message = nl2br(htmlspecialchars($reply->message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
                    $reply_date = $reply->date;
                    $replies_html .= "
                        <table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0'
                            style='width:100%; margin-bottom:12px; background-color:#50301D; border:1px solid #BB9457; border-radius:8px;'>
                            <tr>
                                <td style='padding:14px 16px;'>
                                    <table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0'>
                                        <tr>
                                            <td style='color:#FFE6A7; font-size:14px; font-weight:bold;'>
                                                {$reply_owner}
                                            </td>
                                            <td align='right' style='color:#BB9457; font-size:11px;'>
                                                {$reply_date}
                                            </td>
                                        </tr>
                                    </table>

                                    <div style='margin-top:12px; color:#FFE6A7; font-size:14px; line-height:1.6;'>
                                        {$reply_message}
                                    </div>
                                </td>
                            </tr>
                        </table>
                    ";
                }
                if ($replies_html == ""){
                    $replies_html = "<p style='color: #BB9457;'>No replies have been posted yet.</p>";
                }
            }
            // html template
            $mail_template = file_get_contents(__DIR__ . "/../email_templates/ticket_transcript.html");
            $template_replace = [
                '{{brand_logo}}' => $db_config["brand_logo"] != "" ? "<img src='" . htmlspecialchars($db_config["brand_logo"], ENT_QUOTES, 'UTF-8') . "' alt='" . htmlspecialchars($data["username"], ENT_QUOTES, 'UTF-8') . " logo' width='450px'>" : "",
                '{{brand_name}}' => htmlspecialchars($db_config["brand_name"], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{username}}' => htmlspecialchars($owner, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{ticket_id}}' => $ticket_id,
                '{{ticket_subject}}' => htmlspecialchars($subject, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{affected_service}}' => htmlspecialchars($affected_service != "" ? $affected_service : "-", ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
                '{{ticket_body}}' => nl2br(htmlspecialchars($ticket_body, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')),
                '{{ticket_opendate}}' => $open_date,
                '{{ticket_replies}}' => $replies_html
            ];

            $mail_template = str_replace(array_keys($template_replace), array_values($template_replace), $mail_template);

            if ($use_mailtrap) {
                $payload = [
                    'from' => [
                        'email' => $db_config["mailtrap_sender"],
                        'name'  => $db_config["brand_name"],
                    ],
                    'to' => [
                        [
                            'email' => $recipient,
                        ],
                    ],
                    'subject'  => "{$db_config["brand_name"]}: Ticket transcript #{$ticket_id}",
                    'html' => $mail_template,
                    'text'     => "Hello there!\nBelow is your requested ticket transcript for Ticket #{$ticket_id}."
                ];
            } else {
                // SMTP
                smtp($recipient, $mail_template, "{$db_config["brand_name"]}: Ticket transcript #{$ticket_id}", "Hello there!\nBelow is your requested ticket transcript for Ticket #{$ticket_id}.");
            }
            break;
        default:
            outputMessage("error", [["message", "Could not find email template for provided email type."]], true);
            break;
    }

    if ($use_mailtrap) {
        $api_token = dehash_contents($db_config["mailtrap_api"]);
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
        }
    }
}