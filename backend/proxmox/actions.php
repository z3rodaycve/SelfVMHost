<?php
if (!defined('is_backend')){
    die('Direct access is not permitted.');
}

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require_once 'config.php';
require_once __DIR__ . '/../misc/misc.php';

use Proxmox\Request;
use Proxmox\Nodes;

function waitForCommandExec($nodes, $node, $vmid, $upid, $timeout = 600)
{
    $deadline = time() + $timeout;

    do {
        $response = $nodes->qemuAgentExecStatus($node, $vmid, ["pid" => $upid]);
        $status = $response->data ?? null;

        if ($status->exited == true) {
            return $status;
        }

        usleep(500000);
    } while (time() < $deadline);

    outputMessage("error", [["message", "Proxmox task timed out"]], true);
}

function actionVirtualMachine($node, $token_value, $username, $vmid, $action_type, $is_admin = false)
{
    if ($action_type == "delete") {
        Request::Login(privilegeLogin());
    } else if ($is_admin) { 
        Request::Login(privilegeLogin());
    } else {
        $db_config = getDBConfig();
        $login_data = [
            'hostname' => getHost(),
            'username' => $username,
            'realm' => 'pve',
            'token_name' => "{$db_config['proxmox_token_prefix']}_" . $username,
            'token_value' => $token_value
        ];
        Request::Login($login_data);
    }
    $nodes = new Nodes();

    switch ($action_type) {
        case "start":
            $status = $nodes->qemuStart($node, $vmid);
            break;
        case "shutdown":
            $status = $nodes->qemuShutdown($node, $vmid);
            break;
        case "force_stop":
            $status = $nodes->qemuStop($node, $vmid);
            break;
        case "reboot":
            $status = $nodes->qemuReboot($node, $vmid);
            break;
        case "delete":
            $status = $nodes->deleteQemu($node, $vmid, ["purge" => 1, "destroy-unreferenced-disks" => 1]);
            break;
        default:
            outputMessage("error", [["message", "Invalid action type."]], true);
    }

    return $status;
}

function getIPVirtualMachine($node, $token_value, $username, $vmid, $isadmin = false)
{
    if ($isadmin) {
        Request::Login(privilegeLogin());
    } else {
        $db_config = getDBConfig();
        $login_data = [
            'hostname' => getHost(),
            'username' => $username,
            'realm' => 'pve',
            'token_name' => "{$db_config['proxmox_token_prefix']}_" . $username,
            'token_value' => $token_value
        ];
        Request::Login($login_data);
    }

    $nodes = new Nodes();
    $ip = $nodes->qemuAgentNetworkGetInterfaces($node, $vmid, ["node" => $node, "vmid" => $vmid]);

    if (isset($ip->message)) {
        if (str_contains($ip->message, "is not running")) {
            outputMessage("error", [["message", "Error while trying to get IP address: VM Service is not running."]], true);
        } else if (str_contains($ip->message, "QEMU guest agent is not running")) {
            outputMessage("error", [["message", "Error while trying to get IP address: QEMU guest agent is not running on the VM Service."]], true);
        } else {
            outputMessage("error", [["message", "Error while trying to get IP address: Other Proxmox API error."]], true);
        }
    }

    $result = $ip->data->result;

    foreach ($result as $interface) {
        if ($interface->name == "eth0") {
            foreach ($interface->{'ip-addresses'} as $address) {
                if ($address->{'ip-address-type'} == "ipv4") {
                    $ip_address = $address->{'ip-address'};
                    break 2;
                }
            }
        }
    }
    return $ip_address;
}

function executeCommandVirtualMachine($node, $vmid, $send_command)
{
    Request::Login(privilegeLogin());
    $nodes = new Nodes();

    $args = json_decode($send_command, true);
    
    $command = $nodes->qemuAgentExec($node, $vmid, ["command" => $args]);

    if (isset($command->data->pid)) {
        $command_result = waitForCommandExec($nodes, $node, $vmid, $command->data->pid);
        
        return [
            "stdout" => $command_result->{"out-data"} ?? "",
            "stderr" => $command_result->{"err-data"} ?? "",
            "exitcode" => $command_result->{"exitcode"} ?? 0
        ];
    } else {
        outputMessage("error", [["message", "Entered command could not be executed (probably invalid command). Please try again later."]], true);
    }
}