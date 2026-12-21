<?php
session_start();
define('is_backend', TRUE);

// hide error reporting
error_reporting(E_ERROR | E_PARSE);
// cors
$protocol = isset($_SERVER['HTTPS']) ? 'https' : 'http';
header("Access-Control-Allow-Origin: {$protocol}://localhost");
header("Access-Control-Allow-Credentials: true");

require_once 'misc/database.php';
require_once 'misc/misc.php';
require_once 'misc/emailer.php';
require 'proxmox/assign_resources.php';
require_once 'proxmox/config.php';
require_once 'proxmox/actions.php';

if (!isset($_SESSION["username"]) || !checkIfAdmin($_SESSION["username"])) {
    outputMessage("error", [["message", "You do not have permission to create services."]], true);
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (checkIfAdmin($_SESSION["username"])) {
        $username = $_SESSION["username"];

        // service configuration
        $service_owner = isset($_POST["service_owner"]) ? $_POST["service_owner"] : $username;
        $owner_check = $conn->prepare("SELECT `username` FROM `accounts` WHERE `username` = ? AND `role` <> 'banned'");
        $owner_check->bind_param("s", $service_owner);
        $owner_check->execute();
        if ($owner_check->get_result()->num_rows !== 1) {
            outputMessage("error", [["message", "Selected service owner does not exist / is  unavailable."]], true);
        }
        $service_type = $_POST["service_type"];
        $service_length = isset($_POST["service_length"]) ? (int)$_POST["service_length"] : 'N/A';

        // virtual machine configuration
        $vcpu = $_POST["vcpu"];
        $cpu_sockets = $_POST["cpu_sockets"];
        $ram_memory = $_POST["ram_memory"];
        $network_face = $_POST["network_face"];
        $iso = $_POST["iso"];
        $system_disk = isset($_POST["system_disk"]) ? $_POST["system_disk"] : 0;
        $scsi_disk = isset($_POST["scsi_disk"]) ? json_decode($_POST["scsi_disk"], true) : null;
        $virtio_disk = isset($_POST["virtio_disk"]) ? json_decode($_POST["virtio_disk"], true) : null;
        $virtio_disk = isset($_POST["virtio_disk"]) ? json_decode($_POST["virtio_disk"], true) : null;
        $ide_disk = isset($_POST["ide_disk"]) ? json_decode($_POST["ide_disk"], true) : null;
        $sata_disk = isset($_POST["sata_disk"]) ? json_decode($_POST["sata_disk"], true) : null;
        $friendly_name = isset($_POST["vm_friendlyname"]) ? $_POST["vm_friendlyname"] : null;
        $allow_portforwarding = isset($_POST["allow_portforwarding"]) && in_array(strtolower((string)$_POST["allow_portforwarding"]), ["true"], true) ? 1 : 0;

        // web hosting
        $domain_name = isset($_POST["domain_name"]) ? $_POST["domain_name"] : '';
        $ftpuser_password = base64_encode(openssl_random_pseudo_bytes(32)); // ftp password
        $ftp_user = "debian"; // default linux username

        $db_config = getDBConfig();
        $preferred_node = $db_config["nodes"];
        if (empty($service_type)) {
            outputMessage("error", [["message", "Service type cannot be empty. Please try again."]], true);
        } else if ($service_type == "web_hosting") {
            if ($db_config["whois_api"] == "" || strlen($db_config["whois_api"])) {
                outputMessage("error", [["message",  "In order to create web-hosting, enter your WHO.is API key in settings."]], true);
            }
        }

        // proxmox user api
        $owner_api = getUserToken($service_owner);
        $api_token_id = $owner_api[0];
        $api_token_value = $owner_api[1];
        
        // get usable vmid
        $vmid = 0;
        $vmid_range = explode('-', $db_config["vmid_range"]);
        $service_vmid = 0;
        $db_table = '';
        if ($service_type == "virtual_machines") {
            $db_table = "virtual_machines";
        } else if ($service_type == "web_hosting") {
            $db_table = "web_hosting";
        } else {
            outputMessage("error", [["message", "Unknown service type."]], true);
        }

        $vmid_sql = "SELECT `proxmox_vmid` FROM (SELECT `proxmox_vmid` FROM `virtual_machines` WHERE `proxmox_vmid` BETWEEN ? AND ? UNION ALL SELECT `proxmox_vmid` FROM `web_hosting` WHERE `proxmox_vmid` BETWEEN ? AND ?) AS vmids ORDER BY `proxmox_vmid` DESC LIMIT 1";
        $vmid_stmt = $conn->prepare($vmid_sql);
        $vmid_stmt->bind_param("ssss", $vmid_range[0], $vmid_range[1], $vmid_range[0], $vmid_range[1]);
        $vmid_stmt->execute();
        $vmid_result = $vmid_stmt->get_result();

        $vmid_row = $vmid_result->fetch_assoc();
        $service_vmid = $vmid_row["proxmox_vmid"] ? $vmid_row["proxmox_vmid"] + 1 : null;

        if ($service_vmid === null || $service_vmid < $vmid_range[0]) {
            $service_vmid = $vmid_range[0] + 1;
        }


        // get user saved ssh keys
        $ssh_keys = [];
        $sshkeys_sql = "SELECT `ssh_keys` FROM `accounts` WHERE `username` = ?";
        $sshkeys_stmt = $conn->prepare($sshkeys_sql);
        $sshkeys_stmt->bind_param("s", $service_owner);
        $sshkeys_stmt->execute();
        $sshkeys_result = $sshkeys_stmt->get_result();
        $sshkeys_row = $sshkeys_result->fetch_assoc();

        $ssh_keys = json_decode($sshkeys_row["ssh_keys"], true);

        $uuid = generateUUID();
        if ($service_type == "virtual_machines") {
            $result = createVirtualMachine($preferred_node, $service_owner, $uuid, $service_vmid, $vcpu, $cpu_sockets, $ram_memory, $network_face, $iso, $ssh_keys, $system_disk, $scsi_disk, $virtio_disk, $ide_disk, $sata_disk);
        } else {
            // same template/iso as virtual machine, but with changed cloud-init config
            $result = createWebHosting($preferred_node, $service_owner, $uuid, $ftpuser_password, $service_vmid, $vcpu, $cpu_sockets, $ram_memory, $network_face, $iso, $system_disk, $scsi_disk, $virtio_disk, $ide_disk, $sata_disk);
        }
        if (!$result) {
            outputMessage("error", [["message", "Failed to create {$service_type}. Please try again later."]], true);
        }

        // start the VM
        actionVirtualMachine($preferred_node, $api_token_value, $service_owner, $service_vmid, "start");

        // save service to user
        $friendly_name = $friendly_name != null && $friendly_name != '' ? $friendly_name : randomFriendlyName();
        $current_date = date("Y-m-d H:i:s");

        $domain =  boolval($db_config["panel_https"]) == true ? "https://{$db_config['panel_url']}/" : "http://{$db_config['panel_url']}/";
        $overview_url = $domain;

        $service_sql = "INSERT INTO `services` (`service_type`, `uuid`, `owner`, `created_date`) VALUES (?, ?, ?, ?)";
        $service_stmt = $conn->prepare($service_sql);
        $service_stmt->bind_param("ssss", $service_type, $uuid, $service_owner, $current_date);
        if (!$service_stmt->execute()) {
            outputMessage("error", [["message", "Failed to save service to the service owner. Please try again."]], true);
        }

        $service_type_label = "";
        if ($service_type == "virtual_machines") {
            $vm_sql = "INSERT INTO `virtual_machines` (`uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `allow_portforwarding`, `date_of_creation`, `os_name`, `network`, `owner`) VALUES (?,?,?,?,?,?,?,?,?)";
            $vm_stmt = $conn->prepare($vm_sql);
            $vm_stmt->bind_param("ssissssss", $uuid, $friendly_name, $service_vmid, $preferred_node, $allow_portforwarding, $current_date, $iso, $network_face, $service_owner);
            $vm_stmt->execute();

            $overview_url .= "vm_overview/{$uuid}";
            $service_type_label = "Virtual Machine"; // for emails
        } else if ($service_type == "web_hosting") {
            $hashed_ftp_pass = hash_contents($ftpuser_password);
            $local_hostname = "";

            // fetch whois
            $whois_response = whois($domain_name);
            $whois_data = json_decode($whois_response, true);
            $domain_registrar = "-";
            if (is_array($whois_data) && isset($whois_data["registrar"])) {
                $domain_registrar = trim((string)$whois_data["registrar"]);
                if ($domain_registrar == "") {
                    $domain_registrar = "-";
                }
            }

            $webhost_sql = "INSERT INTO `web_hosting` (`uuid`, `friendly_name`, `proxmox_vmid`, `proxmox_node`, `domain_name`, `domain_registrar`, `ftp_user`, `ftp_password`, `local_hostname`, `network`, `date_of_creation`, `owner`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)";
            $webhost_stmt = $conn->prepare($webhost_sql);
            $webhost_stmt->bind_param("ssisssssssss", $uuid, $friendly_name, $service_vmid, $preferred_node, $domain_name, $domain_registrar, $ftp_user, $hashed_ftp_pass, $local_hostname, $network_face, $current_date, $service_owner);
            $webhost_stmt->execute();

            $overview_url .= "webhost_overview/{$uuid}";
            $service_type_label = "Web Hosting"; // for emails
        }

        // send email to user
        $ram_gb = ceil($ram_memory / 1024);
        $email_data = [
            "username" => $service_owner,
            "url" => $overview_url,
            "domain" => $domain,
            "service_type" => $service_type_label,
            "service_uuid" => $uuid,
            "specs" => $service_type == "web_hosting" ? "{$vcpu}vCPUs, {$ram_gb}GB RAM" : "{$vcpu}vCPUs, {$ram_gb}GB RAM, {$iso}",
        ];

        // get user email
        $useremail_sql = "SELECT `email` FROM `accounts` WHERE `username` = ?";
        $useremail_stmt = $conn->prepare($useremail_sql);
        $useremail_stmt->bind_param("s", $service_owner);
        $useremail_stmt->execute();
        $useremail_result = $useremail_stmt->get_result();
        $useremail_row = $useremail_result->fetch_assoc();
        $user_email = $useremail_row["email"];

        send_email("new_service", $user_email, $email_data);

        if ($service_type == "virtual_machines") {
            outputMessage("ok", [["message", "Successfully created a new {$service_type_label}."], ["uuid", $uuid]], true);
        } else if ($service_type == "web_hosting") {
            // send ftp password (for web-hosting)
            $ftp_data = [
                "username" => $service_owner,
                "domain" => $domain,
                "service_uuid" => $uuid,
                "ftp_password" => $ftpuser_password,
                "ftp_user" => $ftp_user
            ];
            send_email("ftp_password", $user_email, $ftp_data);
            outputMessage("ok", [["message", "Successfully created a new {$service_type_label}."], ["uuid", $uuid], ["ftp_password", $ftpuser_password]], true);
        }
    } else {
        outputMessage("error", [["message", "You don't have permission to view this page."]], true);
    }
} else {
    outputMessage("error", [["message", "This endpoint does not allow " . $_SERVER["REQUEST_METHOD"] . " request method."]], true);
}
