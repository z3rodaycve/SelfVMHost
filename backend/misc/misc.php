<?php

function outputMessage($status, $message_body, $die)
{
    $status_msg = new stdClass();
    $status_msg->status = $status;

    foreach ($message_body as $parameter) {
        $body = $parameter[0];
        $status_msg->$body = $parameter[1];
    }

    echo json_encode($status_msg);
    if ($die) {
        die();
    }
}

function randomFriendlyName()
{
    $words = [
        [
            'Awesome',
            'Surprising',
            'Curious',
            'Mysterious',
            'Brilliant',
            'Chaotic',
            'Cosmic',
            'Fantastic',
            'Suspicious',
            'Confused',
            'Nervous',
            'Sneaky',
        ],
        [
            'Host',
            'Machine',
            'Cloud',
            'Hosting',
            'Platform',
            'Agent',
            'Kernel',
            'Vault',
            'Terminal',
            'System',
            'Service'
        ]
    ];

    return $words[0][array_rand($words[0], 1)] . $words[1][array_rand($words[1], 1)];
}


function generateEmailHash($email){
    return md5($email . time());
}