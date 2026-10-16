<?php
$server = "localhost";
$username = "root";
$password = "";
$db_name = "selfvmhost";
$hash_secret_key = "92c439e60e4ae82e6c839782eda1080ab8b34900b5c1f94d71770eb5484a3c9f";

$conn = new mysqli($server, $username, $password, $db_name);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

function hash_contents($content)
{
    global $hash_secret_key;

    $bin_secretkey = sodium_hex2bin($hash_secret_key);

    $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    $hashed_contents = sodium_crypto_secretbox($content, $nonce, $bin_secretkey);
    $hashed_result = sodium_bin2base64($nonce . $hashed_contents, SODIUM_BASE64_VARIANT_ORIGINAL);

    // overwrite memory to prevent leakeage of keys/message
    sodium_memzero($content);
    sodium_memzero($nonce);
    sodium_memzero($bin_secretkey);

    return $hashed_result;
}

function dehash_contents($content)
{
    global $hash_secret_key;

    $bin_secretkey = sodium_hex2bin($hash_secret_key);
    $hashed_contents = sodium_base642bin($content, SODIUM_BASE64_VARIANT_ORIGINAL);

    $nonce = mb_substr($hashed_contents, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES, '8bit');
    $hashed_text = mb_substr($hashed_contents, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES, null, '8bit');

    $dehashed = sodium_crypto_secretbox_open($hashed_text, $nonce, $bin_secretkey);

    if ($dehashed === false) {
        die('Could not decrypt');
    }

    // overwrite memory to prevent leakeage of keys/message
    sodium_memzero($content);
    sodium_memzero($bin_secretkey);
    sodium_memzero($nonce);

    return $dehashed;
}