<?php
session_start();
define('is_backend', true);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once '../cloudflare/config.php';
require_once __DIR__ . '/../misc/database.php';
require_once __DIR__ . '/../misc/misc.php';
require_once __DIR__ . '/../proxmox/actions.php';

$username = "";
if ($_SESSION["username"]) {
    $username = $_SESSION["username"];
} else {
    outputMessage("error", [["message", "In order to see your services you must be logged in."]], true);
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!isset($_SESSION["username"])) {
        outputMessage("error", [["message", "You must be logged in order to continue."]], true);
    }

    if (!isset($_POST["uuid"]) or !isset($_POST["service_type"]) or !isset($_POST["action_type"])) {
        outputMessage("error", [["message", "UUID/service/action type parameters were not set"]], true);
    }

    $uuid = $_POST["uuid"];
    $service_type = $_POST["service_type"];
    $action_type = $_POST["action_type"];
    $is_admin = checkIfAdmin($username);
    $table = '';

    if ($service_type == "virtual_machines") {
        $table = "virtual_machines";
    } else if ($service_type == "web_hosting") {
        $table = "web_hosting";
    } else {
        outputMessage("error", [["message", "Invalid service type"]], true);
    }

    if (!in_array($action_type, ["start", "shutdown", "force_stop", "reboot", "delete"], true)) {
        outputMessage("error", [["message", "Invalid service type"]], true);
    }
    $proxmox_node = '';
    $proxmox_vmid = '';

    // proxmox user api
    $api = getUserToken($username);
    $api_token_value = $api[1];

    // check for UUID in table
    if ($action_type === "delete" && !$is_admin) {
        outputMessage("error", [["message", "Only administrators can delete services."]], true);
    }
    
    $check_sql = "";
    if ($is_admin) {
        $check_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$table` WHERE `uuid` = ?";
    } else {
        $check_sql = "SELECT `proxmox_vmid`, `proxmox_node` FROM `$table` WHERE `uuid` = ? AND `owner` = ?";
    }
    $check_stmt = $conn->prepare($check_sql);
    if ($is_admin) {
        $check_stmt->bind_param("s", $uuid);
    } else {
        $check_stmt->bind_param("ss", $uuid, $username);
    }
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();

    if ($check_result->num_rows > 0) {
        $row = $check_result->fetch_assoc();
        $proxmox_node = $row["proxmox_node"];
        $proxmox_vmid = $row["proxmox_vmid"];
    } else {
        outputMessage("error", [["message", "Could not find {$table} with the provided UUID."]], true);
    }

    if ($is_admin) {
        $action_result = actionVirtualMachine($proxmox_node, $api_token_value, $username, $proxmox_vmid, $action_type, true);
    } else {
        $action_result = actionVirtualMachine($proxmox_node, $api_token_value, $username, $proxmox_vmid, $action_type);
    }
    if ($action_result->data) {
        if ($action_type == "delete") {
            $delete_sql = "DELETE FROM `$table` WHERE `uuid` = ?";
            $delete_stmt = $conn->prepare($delete_sql);
            $delete_stmt->bind_param("s", $uuid);
            if ($delete_stmt->execute()) {

                // delete from services
                $delete_service_sql = "DELETE FROM `services` WHERE `uuid` = ?";
                $delete_service_stmt = $conn->prepare($delete_service_sql);
                $delete_service_stmt->bind_param("s", $uuid);
                if (!$delete_service_stmt->execute()) {
                    outputMessage("error", [["message", "Could not delete/unlink service UUID ({$uuid})."]], true);
                }

                // delete forwarding rules
                $forward_select_sql = "SELECT `forward_url`, `forward_dnsrecord` FROM `forwarding` WHERE `uuid` = ?";
                $forward_select_stmt = $conn->prepare($forward_select_sql);
                $forward_select_stmt->bind_param("s", $uuid);
                $forward_select_stmt->execute();
                $forward_result = $forward_select_stmt->get_result();

                $forwarding_rules = [];
                while ($f_row = $forward_result->fetch_assoc()) {
                    array_push($forwarding_rules, $f_row);
                }

                if (!empty($forwarding_rules)) {
                    $creds = get_cloudflare_creds();

                    // remove ingress configuration
                    $forward_hostnames = array_column($forwarding_rules, "forward_url");

                    $tunnel_config = cloudflare_request("GET", "accounts/{$creds['cloudflare_account_id']}/cfd_tunnel/{$creds['cloudflare_tunnel_id']}/configurations");
                    $config = $tunnel_config["config"];
                    $ingress = $tunnel_config["config"]["ingress"] ?? [];

                    $config["ingress"] = array_values(array_filter($config["ingress"] ?? [], fn($rule) => !in_array($rule["hostname"] ?? "", $forward_hostnames, true)));
                    cloudflare_request("PUT", "accounts/{$creds['cloudflare_account_id']}/cfd_tunnel/{$creds['cloudflare_tunnel_id']}/configurations", ["config" => $config]);

                    // remove dns record
                    foreach ($forwarding_rules as $forward_row) {
                        cloudflare_request("DELETE", "zones/{$creds['cloudflare_zone_id']}/dns_records/{$forward_row['forward_dnsrecord']}");
                    }

                    // lastly we delete it from forwarding database
                    $delete_sql = "DELETE FROM `forwarding` WHERE `uuid` = ?";
                    $delete_stmt = $conn->prepare($delete_sql);
                    $delete_stmt->bind_param("s", $uuid);
                    $delete_stmt->execute();
                }
                outputMessage("ok", [["message", "Successfully deleted UUID ({$uuid})."]], true);
            } else {
                outputMessage("error", [["message", "Could not delete service from database - UUID ({$uuid})."]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "Could not perform action ({$action_type}) to UUID ({$uuid})."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER["REQUEST_METHOD"]} request method."]], true);
}