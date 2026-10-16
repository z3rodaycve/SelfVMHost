<?php
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/misc/PSRClock.php';

use OTPHP\TOTP;
use SelfVMHost\PSRClock;

$clock = new PSRClock();

function totp_new_secret($username)
{
    global $clock;
    $otp = TOTP::generate($clock);
    $otp->setLabel("{$username}");
    $otp->setIssuer("SelfVMHost");
    $otp->setPeriod(30);
    $otp->setDigits(6);
    return $otp->getSecret();

    // $grCodeUri = $otp->getQrCodeUri("https://api.qrserver.com/v1/create-qr-code/?data=[DATA]&size=300x300&ecc=M", "[DATA]");
    // echo "<img src='{$grCodeUri}'>";
}

function totp_verify($secret, $code)
{
    global $clock;

    $otp = TOTP::createFromSecret($secret, $clock);

    if ($code === $otp->now()){
        return true;
    } else {
        return false;
    }
}

// totp_new_secret('admin');
// totp_verify();