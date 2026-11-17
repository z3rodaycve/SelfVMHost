<?php
define('is_backend', true);
require_once __DIR__ . "/../misc/database.php";
require_once __DIR__ . "/../misc/misc.php";
require_once __DIR__ . "/../proxmox/config.php";

$db_config = getDBConfig();
$cloudflare_api_key = $db_config["cloudflare_apikey"];

function get_cloudflare_creds()
{
    global $db_config;

    $cloudflare_account_id = dehash_contents($db_config["cloudflare_accountid"]);
    $cloudflare_zone_id = dehash_contents($db_config["cloudflare_zoneid"]);
    $cloudflare_tunnel_id = dehash_contents($db_config["cloudflare_tunnel"]);

    return [
        "cloudflare_account_id" => $cloudflare_account_id,
        "cloudflare_zone_id" => $cloudflare_zone_id,
        "cloudflare_tunnel_id" => $cloudflare_tunnel_id
    ];
}


function cloudflare_request($method, $endpoint, $body = "")
{
    global $cloudflare_api_key;

    $url = "https://api.cloudflare.com/client/v4/" . $endpoint;
    $ch = curl_init($url);

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => [
            "Authorization: Bearer " . dehash_contents($cloudflare_api_key),
            "Content-Type: application/json",
        ],
        CURLOPT_TIMEOUT => 30,
    ]);

    if (!empty($body)) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }

    $response = curl_exec($ch);
    $status_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    $data = json_decode($response, true);

    if ($response == false) {
        outputMessage("error", [["message", "No response back from Cloudflare. Please try again later."]], true);
    }


    if ($status_code < 200 || $status_code >= 300 || !is_array($data)) {
        outputMessage("error", [["message", "Error while trying to make request to Cloudflare. Please try again later."], ["data", $data]], true);
    }

    return $data["result"];
}
