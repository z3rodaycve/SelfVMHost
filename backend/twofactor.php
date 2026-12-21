<?php
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/misc/psrclock.php';

use OTPHP\TOTP;
use SelfVMHost\PSRClock;

$clock = new PSRClock();

function totp_new_secret($username)
{
    global $clock;

    require_once __DIR__ . '/proxmox/config.php';
    $db_config = getDBConfig();

    $otp = TOTP::generate($clock);
    $otp->setLabel("{$username}");
    $otp->setIssuer($db_config['brand_name']);
    $otp->setPeriod(30);
    $otp->setDigits(6);
    return $otp->getSecret();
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