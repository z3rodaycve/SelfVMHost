<?php
// if (!defined('is_backend')){
//     die('Direct access is not permitted.');
// }

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require_once 'config.php';

use Proxmox\Request;
use Proxmox\Nodes;

function parseVMDetails($vmid, $node, $token_id, $token_value, $username, $is_admin = false)
{
    if (!$is_admin) {
        $login_data = [
            'hostname' => getHost(),
            'username' => $username,
            'realm' => 'pve',
            'token_name' => $token_id,
            'token_value' => $token_value
        ];

        Request::Login($login_data);
    } else {
        Request::Login(privilegeLogin());
    }

    $nodes = new Nodes();

    $vm = $nodes->qemuConfig($node, $vmid);

    $storage_space = 0;
    foreach ($vm->data as $disk) {
        $disk_size = preg_match('/(?:^|,)size=(\d+)([KMGT]B?)/i', $disk, $disk_info);
        if ($disk_info[2] == "G") {
            $storage_space += $disk_info[1] * 1000;
        } else if ($disk_info[2] == "M") {
            $storage_space += $disk_info[1];
        }
    }

    $vm_storage = $nodes->qemuAgentGetFsinfo($node, $vmid);
    $vm_freespace = 0;
    if (!$vm_storage->message == "No QEMU guest agent configured"){
    }

    $vm_details = [
        "vcpus" => $vm->data->cores,
        "installed_memory" => $vm->data->memory,
        "storage_space" => $storage_space,
        "available_space" => $vm_freespace
    ];

    return json_encode($vm_details);
}


function parseStorageOptions($node)
{
    // $login_data = [
    //     'hostname' => getHost(),
    //     'username' => $username,
    //     'realm' => 'pve',
    //     'token_name' => $tokenid,
    //     'token_value' => $token_value
    // ];
    // Request::Login($login_data);

    Request::Login(privilegeLogin());
    $nodes = new Nodes();

    $storage_options = [];
    $all_storage = $nodes->Storage($node);
    $s_index = 0;

    foreach ($all_storage->data as $storage_key) {
        $type = $storage_key->type;
        $storage_name = $storage_key->storage;
        $total_size = $storage_key->total / (1024 ** 3); // in gib
        $available_size = $storage_key->avail / (1024 ** 3); // in gib

        $storage_options[$s_index] = [
            "disk_type" => $type,
            "storage_name" => $storage_name,
            "total_gib" => $total_size,
            "available_gib" => $available_size

        ];
        $s_index++;
    }

    return $storage_options;
}

function parseNetworkOptions($node)
{
    // $login_data = [
    //     'hostname' => getHost(),
    //     'username' => $username,
    //     'realm' => 'pve',
    //     'token_name' => $tokenid,
    //     'token_value' => $token_value
    // ];
    // Request::Login($login_data);

    Request::Login(privilegeLogin());
    $nodes = new Nodes();

    $network_options = [];
    $all_networks = $nodes->Network($node);
    $n_index = 0;

    foreach ($all_networks->data as $network_key) {
        if ($network_key->gateway) {
            $gateway = $network_key->gateway;
            $comments = $network_key->comments;
            $cidr = $network_key->cidr;
            $ip_address = $network_key->address;
            $iface = $network_key->iface;

            $network_options[$n_index] = [
                "interface" => $iface,
                "network_gateway" => $gateway,
                "ip_address" => $ip_address,
                "cidr" => $cidr,
                "comments" => $comments
            ];
            $n_index++;
        }
    }

    return $network_options;
}

function parseNodeInfo($node)
{
    // $login_data = [
    //     'hostname' => getHost(),
    //     'username' => $username,
    //     'realm' => 'pve',
    //     'token_name' => $tokenid,
    //     'token_value' => $token_value
    // ];
    // Request::Login($login_data);

    Request::Login(privilegeLogin());
    $nodes = new Nodes();

    $node_info = $nodes->nodeStatus($node);

    $cpu_list = [];
    $c_index = 0;

    $total_memory = round($node_info->data->memory->total / (1024 ** 3));
    $available_memory = round($node_info->data->memory->available / (1024 ** 3));
    $cpu_usage = round($node_info->data->cpu * 100) . "%";
    $uptime = round($node_info->data->uptime / 3600) . "hrs";

    $cpu = $node_info->data->cpuinfo;
    $cpu_list[$c_index] = [
        "frequency" => $cpu->mhz,
        "cores" => $cpu->cores,
        "vcpus" => $cpu->cpus,
        "sockets" => $cpu->sockets,
        "cpu_family" => $cpu->model,
    ];

    var_dump($cpu_list);
}

function parseVMStatus($vmid, $node, $token_id, $token_value, $username, $is_admin = false)
{
    if (!$is_admin) {
        $login_data = [
            'hostname' => getHost(),
            'username' => $username,
            'realm' => 'pve',
            'token_name' => $token_id,
            'token_value' => $token_value
        ];

        Request::Login($login_data);
    } else {
        Request::Login(privilegeLogin());
    }

    $nodes = new Nodes();

    $vm = $nodes->qemuCurrent($node, $vmid);

    $status_data = [
        "status" => $vm->data->status,
        "cpu_usage" => $vm->data->cpu,
        "memory_usage" => ($vm->data->mem * (1024 ** 3)),
        "uptime" => $vm->data->uptime,
        "network_in" => $vm->data->netin,
        "network_out" => $vm->data->netout,
        "disk_read" => $vm->data->diskread,
        "disk_write" => $vm->data->diskwrite
    ];

    return json_encode($status_data);
}

// parseNodeInfo('main-hpe');
// parseNetworkOptions('main-hpe');
// parseStorageOptions('main-hpe');
// parseVMStatus(400, "main-hpe", "", "", "");