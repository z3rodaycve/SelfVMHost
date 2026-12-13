<?php

if (!defined("is_backend")) {
    define("is_backend", TRUE);
}

// disable php warnings
error_reporting(E_ERROR | E_PARSE);

// Tools
function get_temporary_db()
{
    $temp_file = dirname(__DIR__) . ".hidden_creds";
    if (file_exists($temp_file)) {
        $credentials = json_decode(file_get_contents($temp_file), true);

        $db_host = $credentials["db_host"];
        $db_user = $credentials["db_user"];
        $db_pass = $credentials["db_pass"];
        $db_name = $credentials["db_name"];

        $conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

        if ($conn->connect_error) {
            echo json_encode([
                "status" => "error",
                "message" => "Could not establish database connection."
            ]);
            die();
        }
        return $conn;
    }
}

function create_database()
{
    if (!isset($_POST["db_host"]) || !isset($_POST["db_user"]) || !isset($_POST["db_pass"]) || !isset($_POST["db_name"])) {
        http_response_code(400);
        die();
    }

    if (!extension_loaded('sodium')) {
        echo json_encode(["status" => "error", "message" => "Could not load the PHP Libsodium extension. Check your php.ini configuration."]);
        die();
    }

    $db_host = $_POST["db_host"];
    $db_user = $_POST["db_user"];
    $db_pass = $_POST["db_pass"];
    $db_name = $_POST["db_name"];

    $test_conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

    if ($test_conn->connect_error) {
        echo json_encode([
            "status" => "error",
            "message" => "Could not establish database connection."
        ]);
        die();
    }

    // SQL Tables
    $accounts_table = "CREATE TABLE `accounts` (
        `username` text NOT NULL,
        `password` text NOT NULL,
        `email` text NOT NULL,
        `email_hash` text NOT NULL,
        `email_verified` tinyint(1) NOT NULL,
        `2FA` text NOT NULL,
        `role` text NOT NULL,
        `proxmox_tokenid` text NOT NULL,
        `proxmox_api` text NOT NULL,
        `ssh_keys` text NOT NULL,
        `cloudflare_apikey` text NOT NULL,
        `registry_date` datetime NOT NULL,
        `lastlogin_date` datetime NOT NULL,
        `login_history` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $config_table = "CREATE TABLE `config` (
        `nodes` text NOT NULL,
        `webftp_endpoint` text NOT NULL,
        `phpmyadmin_endpoint` text NOT NULL,
        `brand_name` text NOT NULL,
        `brand_logo` text NOT NULL,
        `panel_url` text NOT NULL,
        `panel_https` tinyint(1) NOT NULL,
        `proxmox_token_prefix` text NOT NULL,
        `vmid_range` text NOT NULL,
        `template_storage` text NOT NULL,
        `mailtrap_api` text NOT NULL,
        `mailtrap_sender` text NOT NULL,
        `smtp_host` text NOT NULL,
        `smtp_port` int(11) NOT NULL,
        `smtp_username` text NOT NULL,
        `smtp_password` text NOT NULL,
        `cloudflare_apikey` text NOT NULL,
        `cloudflare_accountid` text NOT NULL,
        `cloudflare_zoneid` text NOT NULL,
        `cloudflare_tunnel` text NOT NULL,
        `cloudflare_domain` text NOT NULL,
        `whois_api` text NOT NULL,
        `ticket_limit` int(11) NOT NULL,
        `enable_tickets` tinyint(1) NOT NULL,
        `uptime_configuration` text NOT NULL,
        `log_retention` int(11) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $forwarding_table = "CREATE TABLE `forwarding` (
        `uuid` text NOT NULL,
        `forward_url` text NOT NULL,
        `forward_dnsrecord` text NOT NULL,
        `port` int(11) NOT NULL,
        `owner` text NOT NULL,
        `cloudflare_owner` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $logs_table = "CREATE TABLE `logs` (
        `log_date` text NOT NULL,
        `log_data` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $services_table = "CREATE TABLE `services` (
        `service_type` text NOT NULL,
        `uuid` text NOT NULL,
        `owner` text NOT NULL,
        `created_date` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $tickets_table = "CREATE TABLE `tickets` (
        `id` INT NOT NULL AUTO_INCREMENT,
        `subject` TEXT NOT NULL,
        `affected_service` TEXT NOT NULL,
        `more_info` TEXT NOT NULL,
        `ticket_replies` TEXT NOT NULL,
        `status` TEXT NOT NULL,
        `owner` TEXT NOT NULL,
        `open_date` DATE NOT NULL,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $vms_table = "CREATE TABLE `virtual_machines` (
        `uuid` text NOT NULL,
        `friendly_name` text NOT NULL,
        `proxmox_vmid` int(11) NOT NULL,
        `proxmox_node` text NOT NULL,
        `allow_portforwarding` tinyint(1) NOT NULL,
        `date_of_creation` datetime NOT NULL,
        `os_name` text NOT NULL,
        `network` text NOT NULL,
        `owner` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $webhost_table = "CREATE TABLE `web_hosting` (
        `uuid` text NOT NULL,
        `friendly_name` text NOT NULL,
        `proxmox_vmid` int(11) NOT NULL,
        `proxmox_node` text NOT NULL,
        `domain_name` text NOT NULL,
        `domain_registrar` text NOT NULL,
        `ftp_user` text NOT NULL,
        `ftp_password` text NOT NULL,
        `local_hostname` text NOT NULL,
        `network` text NOT NULL,
        `date_of_creation` datetime NOT NULL,
        `owner` text NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci";

    $sql_queries = [$accounts_table, $config_table, $forwarding_table, $logs_table, $services_table, $tickets_table, $vms_table, $webhost_table];
    foreach ($sql_queries as $query) {
        if (!$test_conn->query($query)) {
            echo json_encode(["status" => "error", "message" => "Table creation failed {$test_conn->error}"]);
            $test_conn->close();
            die();
        }
    }

    //                              Config

    // generate hashing key
    $secret_key = sodium_crypto_secretbox_keygen();
    $secret_key_hex = sodium_bin2hex($secret_key);

    // save database credentials to PHP handler
    $config_file = dirname(__DIR__, 2) . "/misc/database.php";
    $content = file_get_contents($config_file);
    $content = str_replace(
        ["DB_SERVER", "DB_USERNAME", "DB_PASSWORD",  "DB_NAME", "HASH_SECRET_KEY"],
        [var_export($db_host, true), var_export($db_user, true), var_export($db_pass, true), var_export($db_name, true), var_export($secret_key_hex, true)],
        $content
    );

    if (file_put_contents($config_file, $content, LOCK_EX) === false) {
        echo json_encode(["status" => "error", "message" => "Could not write to configuration file. Check permissions and try again."]);
        die();
    }

    // create temp db file
    $temp_file = dirname(__DIR__) . ".hidden_creds";
    $temp_credentials = [
        "db_host" => $db_host,
        "db_user" => $db_user,
        "db_pass" => $db_pass,
        "db_name" => $db_name
    ];

    if (file_put_contents($temp_file, json_encode($temp_credentials, JSON_PRETTY_PRINT), LOCK_EX) === false) {
        echo json_encode(["status" => "error", "message" => "Could not save temporary credentials. Check permissions and try again."]);
        die();
    }

    $test_conn->close();
    echo json_encode(["status" => "ok", "message" => "Database creation completed", "redirect" => "stage-2.html"]);
}

function brand_customization()
{
    if (!isset($_POST["brand_name"]) || !isset($_POST["brand_logo"]) || !isset($_POST["panel_domain"]) || !isset($_POST["usessl"])) {
        http_response_code(400);
        die();
    }

    $brand_name = $_POST["brand_name"];
    $brand_logo = $_POST["brand_logo"];
    $panel_domain = $_POST["panel_domain"];
    $use_ssl = filter_var($_POST["usessl"], FILTER_VALIDATE_BOOLEAN) ? 1 : 0; // true or false

    $db_host = "";
    $db_user = "";
    $db_pass = "";
    $db_name = "";

    // create config
    $conn = get_temporary_db();
    $save_customization_sql = "INSERT INTO `config` (`nodes`, `webftp_endpoint`, `phpmyadmin_endpoint`, `brand_name`, `brand_logo`, `panel_url`, `panel_https`, `proxmox_token_prefix`, `vmid_range`, `template_storage`, `mailtrap_api`, `mailtrap_sender`, `smtp_host`, `smtp_port`, `smtp_username`, `smtp_password`, `cloudflare_apikey`, `cloudflare_accountid`, `cloudflare_zoneid`, `cloudflare_tunnel`, `cloudflare_domain`, `whois_api`, `ticket_limit`, `enable_tickets`, `uptime_configuration`, `log_retention`) VALUES ('', '', '', ?, ?, ?, ?, '', '', '', '', '', '', 0, '', '', '', '', '', '', '', '', 5, 1, '{\"enable_cpu\":true,\"enable_ram\":true,\"enable_iodelay\":true,\"enable_network\":true}', 168)";
    $save_customization_stmt = $conn->prepare($save_customization_sql);
    $save_customization_stmt->bind_param("sssi", $brand_name, $brand_logo, $panel_domain, $use_ssl);
    if (!$save_customization_stmt->execute()) {
        echo json_encode(["status" => "error", "message" => "Could not overwrite database configuration (brand customization)."]);
        die();
    }

    echo json_encode(["status" => "ok", "message" => "Brand customization completed", "redirect" => "stage-3.html"]);
}

function proxmox_configuration()
{
    if (!isset($_POST["proxmox_node"]) || !isset($_POST["proxmox_hostname"]) || !isset($_POST["proxmox_username"]) || !isset($_POST["proxmox_token"]) || !isset($_POST["proxmox_token_value"]) || !isset($_POST["proxmox_prefix"]) || !isset($_POST["proxmox_vmidrange"]) || !isset($_POST["proxmox_templates"])) {
        http_response_code(400);
        die();
    }

    $proxmox_node = $_POST["proxmox_node"];
    $proxmox_hostname = $_POST["proxmox_hostname"];
    $proxmox_username = $_POST["proxmox_username"];
    $proxmox_token = $_POST["proxmox_token"]; // token name
    $proxmox_token_value = $_POST["proxmox_token_value"];
    $proxmox_prefix = $_POST["proxmox_prefix"];
    $proxmox_vmidrange = $_POST["proxmox_vmidrange"];
    $proxmox_templates = $_POST["proxmox_templates"];

    // update files
    $config_file = dirname(__DIR__, 2) . "/proxmox/config.php";
    $content = file_get_contents($config_file);
    $original_content = $content;

    $content = str_replace(
        ["PROXMOX_HOST", "PROXMOX_USER", "PROXMOX_TOKEN_VALUE", "PROXMOX_TOKEN"],
        [var_export($proxmox_hostname, true), var_export($proxmox_username, true), var_export($proxmox_token_value, true), var_export($proxmox_token, true)],
        $content
    );

    if (file_put_contents($config_file, $content, LOCK_EX) === false) {
        echo json_encode(["status" => "error", "message" => "Could not write to configuration file. Check permissions and try again."]);
        die();
    }

    // check proxmox credentials
    require_once dirname(__DIR__, 2) . '/proxmox/fetch_details.php';

    $uptime_data = NULL;
    try {
        $uptime_data = parseUptimeStatistics($proxmox_node, "hour");
    } catch (Throwable $e) {
        $uptime_data = null;

        echo json_encode(["status" => "error", "message" => "Could not fetch Proxmox endpoint (did you enter your Proxmox credentials?)"]);
        die();
    }

    if (!isset($uptime_data->data)) {
        file_put_contents($config_file, $original_content, LOCK_EX);
        echo json_encode(["status" => "error", "message" => "Could not fetch Proxmox endpoint (check Proxmox Hostname/account credentials)"]);
        die();
    }

    // update db config
    $conn = get_temporary_db();
    $update_config = "UPDATE `config` SET `nodes` = ?, `proxmox_token_prefix` = ?, `vmid_range` = ?, `template_storage` = ?";
    $update_stmt = $conn->prepare($update_config);
    $update_stmt->bind_param("ssss", $proxmox_node, $proxmox_prefix, $proxmox_vmidrange, $proxmox_templates);
    if (!$update_stmt->execute()) {
        echo json_encode(["status" => "error", "message" => "Could not update database configuration (proxmox configuration)."]);
        die();
    }

    echo json_encode(["status" => "ok", "message" => "Proxmox configuration completed", "redirect" => "stage-4.html"]);
}

function cloudflare_setup()
{
    if (!isset($_POST["cloudflare_api"]) || !isset($_POST["cloudflare_accountid"]) || !isset($_POST["cloudflare_zoneid"]) || !isset($_POST["cloudflare_tunnelid"]) || !isset($_POST["cloudflare_domain"])) {
        http_response_code(400);
        die();
    }

    require_once dirname(__DIR__, 2) . "/misc/database.php";

    $cloudflare_api = hash_contents(trim($_POST["cloudflare_api"]));
    $cloudflare_accountid = hash_contents(trim($_POST["cloudflare_accountid"]));
    $cloudflare_zoneid = hash_contents(trim($_POST["cloudflare_zoneid"]));
    $cloudflare_tunnelid = hash_contents(trim($_POST["cloudflare_tunnelid"]));
    $cloudflare_domain = trim($_POST["cloudflare_domain"]);

    // update db config
    $update_config = "UPDATE `config` SET `cloudflare_apikey` = ?, `cloudflare_accountid` = ?, `cloudflare_zoneid` = ?, `cloudflare_tunnel` = ?, `cloudflare_domain` = ?";
    $update_stmt = $conn->prepare($update_config);
    $update_stmt->bind_param("sssss", $cloudflare_api, $cloudflare_accountid, $cloudflare_zoneid, $cloudflare_tunnelid, $cloudflare_domain);
    if (!$update_stmt->execute()) {
        echo json_encode(["status" => "error", "message" => "Could not update database configuration (cloudflare configuration)."]);
        die();
    }

    echo json_encode(["status" => "ok", "message" => "Cloudflare configuration completed", "redirect" => "stage-5.html"]);
}

function mailing_setup()
{
    require_once dirname(__DIR__, 2) . "/misc/database.php";

    // MAILTRAP configuration
    if (!empty(trim($_POST["mailtrap_api"] ?? ""))) {
        $api = hash_contents(trim($_POST["mailtrap_api"]));
        $sender = trim($_POST["mailtrap_sender"]);

        // update db
        $update_config = "UPDATE `config` SET `mailtrap_api` = ?, `mailtrap_sender` = ?, `smtp_host` = '', `smtp_port` = 0, `smtp_username` = '', `smtp_password` = ''";
        $update_stmt = $conn->prepare($update_config);
        $update_stmt->bind_param("ss", $api, $sender);
        if (!$update_stmt->execute()) {
            echo json_encode(["status" => "error", "message" => "Could not update database configuration (mailing configuration)."]);
            die();
        }
    } else {
        // SMTP configuration
        $host = trim($_POST["smtp_host"]);
        $port = filter_var($_POST["smtp_port"] ?? null, FILTER_VALIDATE_INT);
        $username = trim($_POST["smtp_username"]);
        $password = hash_contents($_POST["smtp_password"]);

        if ($host == "" || $port == false || $username == "") {
            echo json_encode(["status" => "error", "message" => "Fill in all SMTP configuration credentials to continue."]);
            die();
        }

        // update db
        $update_config = "UPDATE `config` SET `mailtrap_api` = '', `mailtrap_sender` = '', `smtp_host` = ?, `smtp_port` = ?, `smtp_username` = ?, `smtp_password` = ?";
        $update_stmt = $conn->prepare($update_config);
        $update_stmt->bind_param("siss", $host, $port, $username, $password);
        if (!$update_stmt->execute()) {
            echo json_encode(["status" => "error", "message" => "Could not update database configuration (mailing configuration)."]);
            die();
        }
    }

    echo json_encode(["status" => "ok", "message" => "Installation completed", "redirect" => "stage-6.html"]);
}

function create_admin()
{
    if (!isset($_POST["username"]) || !isset($_POST["password"]) || !isset($_POST["email"])) {
        http_response_code(400);
        die();
    }
    $post_username = $_POST["username"];
    $post_password = password_hash($_POST["password"], PASSWORD_BCRYPT);
    $email = $_POST["email"];

    // create administrator account
    require_once dirname(__DIR__, 2) . "/misc/database.php";
    require_once dirname(__DIR__, 2) . '/proxmox/users.php';

    $conn = get_temporary_db();
    $GLOBALS['conn'] = $conn;

    $user = create_user($post_username, $email);
    $api_tokenid = $user[0];
    $api_hashedkey = hash_contents($user[1]);

    // save user to database
    $current_date = date("Y-m-d H:i:s");

    $admin_acc_sql = "INSERT INTO `accounts` (`username`, `password`, `email`, `email_hash`, `email_verified`, `2FA`, `role`, `proxmox_tokenid`, `proxmox_api`, `ssh_keys`, `cloudflare_apikey`, `registry_date`, `lastlogin_date`, `login_history`) VALUES (?, ?, ?, '', 1, '', 'admin', ?, ?, '', '', ?, ?, '')";
    $admin_acc_stmt = $conn->prepare($admin_acc_sql);
    $admin_acc_stmt->bind_param("sssssss", $post_username, $post_password, $email, $api_tokenid, $api_hashedkey, $current_date, $current_date);
    if (!$admin_acc_stmt->execute()) {
        echo json_encode(["status" => "error", "message" => "Could not create administrator account. Please try again later."]);
        die();
    }

    // delete temporary database file
    $temp_file = dirname(__DIR__) . ".hidden_creds";
    if (file_exists($temp_file)) {
        unlink($temp_file);
    }

    // create installation lock file
    $install_file = dirname(__DIR__, 2) . '/.install';
    if (file_put_contents($install_file, "1") == false) {
        echo json_encode(["status" => "error", "message" => "Could not write to installation file. Please create it manually /backend/.install."]);
        die();
    }

    echo json_encode(["status" => "ok", "message" => "Installation completed.", "redirect" => "installation-completed.html"]);
}

// check for past install
if (file_exists("./.install")) {
    http_response_code(404);
    die();
} else {
    if ($_SERVER['REQUEST_METHOD'] == "POST") {
        if (!isset($_POST["stage"])) {
            http_response_code(400);
            die();
        }
        $stage = $_POST["stage"];

        switch ($stage) {
            case "database_config":
                create_database();
                break;

            case "brand_customization":
                brand_customization();
                break;

            case "proxmox_configuration":
                proxmox_configuration();
                break;

            case "cloudflare_setup":
                cloudflare_setup();
                break;

            case "mailing_setup":
                mailing_setup();
                break;

            case "admin_account":
                create_admin();
                break;

            default:
                http_response_code(400);
                die();
                break;
        }
    } else {
        http_response_code(403);
        die();
    }
}
