<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');

require_once '../cloudflare/config.php';
require_once '../misc/database.php';
require_once '../misc/misc.php';
require_once '../proxmox/actions.php';

$username = '';
$api_token_id = '';
$api_token_value = '';
if ($_SESSION["username"]) {
    $username = $_SESSION["username"];
    $api = getUserToken($_SESSION["username"]);
    $api_token_id = $api[0];
    $api_token_value = $api[1];
} else {
    outputMessage("error", [["message", "In order to enable your service/s you must be logged in."]], true);
}

if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if (!isset($_POST["uuid"])) {
        outputMessage("error", [["message", "UUID of your service is required to continue. Please try again later."]], true);
    }

    $uuid = $_POST["uuid"];
    $port = 22; // for SSH
    $db_config = getDBConfig();
    $preferred_node = $db_config["nodes"];
    $forward_hostname = null;
    $action = isset($_POST["action"]) ? $_POST["action"] : 'add';
    $service_type = isset($_POST["service_type"]) ? $_POST["service_type"] : 'virtual_machines';
    $is_admin = checkIfAdmin($username);

    if ($is_admin) {
        $port = isset($_POST["port"]) ? $_POST["port"] : 22;
        $forward_hostname = isset($_POST["hostname"]) ? $_POST["hostname"] : null;
    }

    if ($port == 22 && $forward_hostname == null) {
        $forward_hostname = "service-{$uuid}.{$db_config['cloudflare_domain']}";
    } else if ($forward_hostname == null) {
        $time = time();
        $forward_hostname = "rp-" . substr($uuid, 0, 5) . "-{$time}.{$db_config['cloudflare_domain']}";
    }

    // check if user owns the UUID
    if ($is_admin) {
        $check_sql = "SELECT `service_type` FROM `services` WHERE `uuid` = ?";
        $check_stmt = $conn->prepare($check_sql);
        $check_stmt->bind_param("s", $uuid);
        $check_stmt->execute();
    } else {
        $check_sql = "SELECT `service_type` FROM `services` WHERE `owner` = ? AND `uuid` = ?";
        $check_stmt = $conn->prepare($check_sql);
        $check_stmt->bind_param("ss", $username, $uuid);
        $check_stmt->execute();
    }
    $check_result = $check_stmt->get_result();
    if ($check_result->num_rows == 1) {
        $check_row = $check_result->fetch_assoc();

        // get service VMID
        if ($is_admin) {
            if ($check_row["service_type"] == "web_hosting") {
                $service_sql = "SELECT `proxmox_vmid`, `domain_name` FROM `web_hosting` WHERE `uuid` = ?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("s", $uuid);
            } else {
                $service_sql = "SELECT `proxmox_vmid` FROM {$check_row['service_type']} WHERE `uuid` = ?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("s", $uuid);
            }
        } else {
            if ($check_row["service_type"] == "web_hosting") {
                $service_sql = "SELECT `proxmox_vmid`, `domain_name` FROM `web_hosting` WHERE `uuid` = ? AND `owner` = ?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("ss", $uuid, $username);
            } else {
                $service_sql = "SELECT `proxmox_vmid` FROM {$check_row['service_type']} WHERE `uuid` = ? AND `owner` = ?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("ss", $uuid, $username);
            }
        }
        $service_stmt->execute();
        $service_result = $service_stmt->get_result();

        if ($service_result->num_rows != 1) {
            outputMessage("error", [["message", "You do not have the permission to perform actions on service #{$uuid}"]], true);
        }

        $service_row = $service_result->fetch_assoc();
        $vmid = $service_row["proxmox_vmid"];
        $domain_name = $check_row["service_type"] == "web_hosting" ? $service_row["domain_name"] : null;

        // get service IP address
        $ip = getIPVirtualMachine($preferred_node, $api_token_value, $username, $vmid, true);

        $creds = get_cloudflare_creds();

        $tunnel_config = cloudflare_request("GET", "accounts/{$creds['cloudflare_account_id']}/cfd_tunnel/{$creds['cloudflare_tunnel_id']}/configurations");
        $config = $tunnel_config["config"];
        $ingress = $tunnel_config["config"]["ingress"] ?? [];

        // create new port forwarding
        if ($action == "add") {
            if ($service_type == "web_hosting") {
                // check if the service was not enabled back in time
                $check_sql = "SELECT `forward_dnsrecord` FROM `forwarding` WHERE `uuid` = ? AND `port` = 80";
                $check_stmt = $conn->prepare($check_sql);
                $check_stmt->bind_param("s", $uuid);
                $check_stmt->execute();
                $check_result = $check_stmt->get_result();
                if ($check_result->num_rows == 1) {
                    outputMessage("error", [["message", "You cannot enable service multiple times."]], true);
                }

                // save virtual machine IP (hostname)
                $save_service_sql = "UPDATE `web_hosting` SET `local_hostname` = ? WHERE `uuid` = ?";
                $save_service_stmt = $conn->prepare($save_service_sql);
                $save_service_stmt->bind_param("ss", $ip, $uuid);
                if (!$save_service_stmt->execute()) {
                    outputMessage("error", [["message", "Failed to save service forwarding to database. Contact administrator to retry."]], true);
                }
            } else {
                // Check if port was not forwarded back in time
                $check_sql = "SELECT `forward_url` FROM `forwarding` WHERE `uuid` = ? AND `port` = ?";
                $check_stmt = $conn->prepare($check_sql);
                $check_stmt->bind_param("si", $uuid, $port);
                $check_stmt->execute();
                $check_result = $check_stmt->get_result();
                if ($check_result->num_rows != 0) {
                    $check_row = $check_result->fetch_assoc();
                    outputMessage("error", [["message", "You cannot enable service multiple times. Below is your access URL for port :{$port}"], ["access_url", $check_row["forward_url"]]], true);
                }
            }

            // Add a new port forwarding to cloudflare tunnel configuration

            // remove existing http catch all error
            $ingress = array_values(array_filter($ingress, fn($rule) => ($rule["service"] ?? "") !== "http_status:404"));

            // add VM IP and redirect it to domain
            $ingress[] = [
                "hostname" => $service_type == "web_hosting" ? $domain_name : $forward_hostname,
                "service" => $service_type == "web_hosting" ? "http://{$ip}:80" : "ssh://{$ip}:{$port}",
            ];

            $ingress[] = [ // add back catch all rule at the end
                "service" => "http_status:404"
            ];

            $config["ingress"] = $ingress;

            // save configuration
            cloudflare_request("PUT", "accounts/{$creds['cloudflare_account_id']}/cfd_tunnel/{$creds['cloudflare_tunnel_id']}/configurations", ["config" => $config]);

            // create DNS record
            $dns_data = [
                "type" => "CNAME",
                "name" => $forward_hostname,
                "content" => "{$creds['cloudflare_tunnel_id']}.cfargotunnel.com",
                "proxied" => true,
                "ttl" => 1
            ];

            if ($service_type == "web_hosting") {
                // update forwarding rule with dns record target
                $dns_record_target = "{$creds['cloudflare_tunnel_id']}.cfargotunnel.com";

                // create new forwarding entry
                $create_sql = "INSERT INTO `forwarding` (`uuid`, `forward_url`, `forward_dnsrecord`, `port`, `owner`, `cloudflare_owner`) VALUES (?,?,?,80,?,'SYSTEM');";
                $create_stmt = $conn->prepare($create_sql);
                $create_stmt->bind_param("ssss", $uuid, $domain_name, $dns_record_target, $username);
                if (!$create_stmt->execute()) {
                    outputMessage("error", [["message", "Could not insert forwarding entry to database. Please try again later."]], true);
                }

                outputMessage("ok", [["message", "Successfully enabled service."], ["local_hostname", $ip]], true);
            } else {
                // put DNS record on selfvmhost cloudflare account
                $dns_record = cloudflare_request("POST", "zones/{$creds['cloudflare_zone_id']}/dns_records", $dns_data);

                // save to database
                $enable_servicesql = "INSERT INTO `forwarding` (`uuid`, `forward_url`, `forward_dnsrecord`, `port`, `owner`, `cloudflare_owner`) VALUES (?,?,?,?,?,'SYSTEM')";
                $enable_service_stmt = $conn->prepare($enable_servicesql);
                $enable_service_stmt->bind_param("sssis", $uuid, $forward_hostname, $dns_record["id"], $port, $username);
                if ($enable_service_stmt->execute()) {
                    outputMessage("ok", [["message", "Successfully enabled service."], ["access", $forward_hostname]], true);
                } else {
                    outputMessage("error", [["message", "Failed to save service forwarding to database. Contact administrator and save your URL."], ["access", $forward_hostname]], true);
                }
            }
        } else if ($action == "remove") {
            // Remove specific port forwarding from cloudflare tunnel configuration
            $rule_sql = "SELECT `forward_url`, `forward_dnsrecord` FROM `forwarding` WHERE `port` = ? AND `uuid` = ?";
            $rule_stmt = $conn->prepare($rule_sql);
            $rule_stmt->bind_param("is", $port, $uuid);
            $rule_stmt->execute();
            $rule_result = $rule_stmt->get_result()->fetch_assoc();

            // remove rule with the hostname
            $ingress = array_values(array_filter($ingress, fn($rule) => ($rule["hostname"] ?? "") !== $rule_result["forward_url"]));

            // add back catch all rule at the end
            $ingress = array_values(array_filter($ingress, fn($rule) => ($rule["service"] ?? "") !== "http_status:404"));
            $ingress[] = [
                "service" => "http_status:404"
            ];
            $config["ingress"] = $ingress;

            // save new configuration
            cloudflare_request("PUT", "accounts/{$creds['cloudflare_account_id']}/cfd_tunnel/{$creds['cloudflare_tunnel_id']}/configurations", ["config" => $config]);

            // delete dns record
            cloudflare_request("DELETE", "zones/{$creds['cloudflare_zone_id']}/dns_records/{$rule_result['forward_dnsrecord']}");

            // save to database
            $delete_servicesql = "DELETE FROM `forwarding` WHERE `forward_url` = ?";
            $delete_service_stmt = $conn->prepare($delete_servicesql);
            $delete_service_stmt->bind_param("s", $rule_result["forward_url"]);
            if ($delete_service_stmt->execute()) {
                outputMessage("ok", [["message", "Successfully removed port (:{$port}) forwarding."]], true);
            } else {
                outputMessage("error", [["message", "Could not remove port (:{$port}) forwarding from database."]], true);
            }
        }
    } else {
        outputMessage("error", [["message", "Could not find the service specified. Do you have permissions for the service?"]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow {$_SERVER['REQUEST_METHOD']} request method."]], true);
}
