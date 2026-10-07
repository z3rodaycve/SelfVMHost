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

?>
