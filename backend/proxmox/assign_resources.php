<?php
if (!defined('is_backend')) {
    die('Direct access is not permitted.');
}

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require_once 'config.php';
require_once __DIR__ . '/../misc/misc.php';
require_once __DIR__ . '/../admin/logs.php';

use Proxmox\Request;
use Proxmox\Nodes;
use Proxmox\Access;

function waitForProxmox($nodes, $node, $upid, $timeout = 600)
{
    $deadline = time() + $timeout;

    do {
        $response = $nodes->tasksStatus($node, $upid);
        $status = $response->data ?? null;

        if (is_array($status)) {
            $status = (object)$status;
        }

        if (!is_object($status)) {
            outputMessage("error", [["message", "Unexpected task response"]], true);
        }

        if (($status->status ?? null) === 'stopped') {
            if (($status->exitstatus ?? null) !== 'OK') {
                outputMessage("error", [["message", "Proxmox task failed - {$status->exitstatus}"]], true);
            }
            return;
        }

        usleep(500000);
    } while (time() < $deadline);

    outputMessage("error", [["message", "Proxmox task timed out"]], true);
}

function createVirtualMachine($node, $username, $uuid, $vmid, $vcpu, $sockets, $ram, $network, $template, $ssh_keys, $system_disk, $scsi_disk = null, $virtio_disk = null, $ide_disk = null, $sata_disk = null)
{
    $db_config = getDBConfig();
    $current_date = date("Y-m-d H:i:s");

    Request::Login(privilegeLogin());
    $nodes = new Nodes();
    $access = new Access();

    // get the template id
    $config = getDBConfig();
    $template_storage = json_decode($config["template_storage"], true);

    $template_id = null;
    if (is_array($template_storage)) {
        foreach ($template_storage as $template_entry) {
            if (isset($template_entry["codename"]) && $template_entry["codename"] == $template) {
                $template_id = (int)$template_entry["vmid"];
                break;
            }
        }
    }
    if ($template_id !== null) {
        $template = $template_id;
    } else {
        outputMessage("error", [["message", "Could not find the specified template for the operating system provided."]], true);
    }

    $clone_vm_data = [
        'newid' => (int)$vmid,
        'name' => "{$db_config['brand_name']}-{$vmid}",
        'full' => 1,
        'description' => "[{$db_config['brand_name']}] Virtual Machine created on {$current_date} - UUID: {$uuid}",
    ];

    $clone_vm = $nodes->qemuClone($node, $template, $clone_vm_data);

    if (!$clone_vm->data) {
        outputMessage("error", [["message", "Could not clone virtual machine using the provided template."]], true);
    }

    waitForProxmox($nodes, $node, $clone_vm->data);

    // add storage to the system disk
    if ($system_disk > 3) {
        $new_size = (int)$system_disk - 3;
        $resize_data = [
            'disk' => 'scsi0',
            'size' => "+{$new_size}G"
        ];

        $resize_vm = $nodes->qemuResize($node, $vmid, $resize_data);
        waitForProxmox($nodes, $node, $resize_vm->data);
    }

    // vm configuration
    $vm_data = [
        'cores' => $vcpu,
        'sockets' => $sockets,
        'memory' => $ram,
        'ostype' => 'l26', // linux

        'agent' => 1,
        'cicustom' => "vendor=local:snippets/{$template}.yaml" // custom cloudinit configuration
    ];

    // SSH keys
    $vm_data["sshkeys"] = rawurlencode(implode("\n", (array)$ssh_keys));

    if ($network !== null) {
        $network_i = 0;
        foreach ($network as $network_face) {
            $vm_data["net{$network_i}"] = "virtio,bridge=$network_face";
            $network_i++;
        }
    }

    // get all types of storages
    $all_disks = [];

    if ($scsi_disk !== null) {
        $scsi_i = 1;
        foreach ($scsi_disk as $scsi) {
            $vm_data["scsi{$scsi_i}"] = $scsi;
            array_push($all_disks, "scsi{$scsi_i}");
            $scsi_i++;
        }
    }

    if ($virtio_disk !== null) {
        $virt_i = 0;
        foreach ($virtio_disk as $virtio) {
            $vm_data["virtio{$virt_i}"] = $virtio;
            array_push($all_disks, "virtio{$virt_i}");
            $virt_i++;
        }
    }

    if ($ide_disk != null) {
        $ide_i = 0;
        foreach ($ide_disk as $ide) {
            if ($ide_i == 2) {
                $ide_i++;
            }
            $vm_data["ide{$ide_i}"] = $ide;
            array_push($all_disks, "ide{$ide_i}");
            $ide_i++;
        }
    }

    if ($sata_disk != null) {
        $sata_i = 0;
        foreach ($sata_disk as $sata) {
            $vm_data["sata{$sata_i}"] = $sata;
            array_push($all_disks, "sata{$sata_i}");
            $sata_i++;
        }
    }

    $vm = $nodes->setQemuConfig($node, $vmid, $vm_data);
    if (isset($vm->errors) || empty($vm->data) && isset($vm->message)) {
        outputMessage("error", [["message", "Config failed: " . json_encode($vm)]], true);
    }

    // add permission for user
    $permissions = [
        'path' => "/vms/{$vmid}",
        'roles' => 'PVEVMUser',
        'users' => "{$username}@pve"
    ];
    $access->updateAcl($permissions);

    createLog("Virtual Machine created - (VMID: {$vmid}, UUID: {$uuid}) | vCPU: {$vcpu} - ({$sockets} sockets), RAM: {$ram}MB, Network Interface: {$network}, Template: {$template}, System Disk: {$system_disk}");
    return true;
}

function updateVirtualMachine($node, $vmid, $vcpu, $ram, $network, $disk_extension)
{
    Request::Login(privilegeLogin());
    $nodes = new Nodes();

    $new_config = [];
    if ($vcpu > 0) {
        $new_config['cores'] = $vcpu;
    }

    if ($ram > 0) {
        $new_config['memory'] = $ram;
    }

    if ($network != '') {
        $new_config['net1'] = $network;
    }

    $update_config = $nodes->createQemuConfig($node, $vmid, $new_config);

    if ($disk_extension > 0) {
        $disk_data = [
            'disk' => "scsi0",
            "size" => "+{$disk_extension}M"
        ];
        $update_disk = $nodes->qemuResize($node, $vmid, $disk_data);
    }

    createLog("Updated configuration for virtual machine - {VMID: $vmid} | vCPU: {$vcpu}, RAM: {$ram}MB, Network Interface: {$network}, Disk extension {$disk_extension}");
    return $update_config;
}

function updateSSHKeys($node, $token_id, $token_value, $username, $vmid, $ssh_keys, $is_admin = false)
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

    $vm_data = [
        "sshkeys" => rawurlencode(trim($ssh_keys)),
    ];

    $update_result = $nodes->setQemuConfig($node, $vmid, $vm_data);
    if (isset($update_result->errors)) {
        outputMessage("error", [["message", "Failed to update SSH keys: " . json_encode(($update_result->errors))]], true);
    }

    $update_cloudinit = $nodes->setQemuCloudinit($node, $vmid);

    if (!isset($update_cloudinit->errors)) {
        createLog("Successfully updated SSH keys for VMID $vmid | Owner: {$username}");
        return true;
    } else {
        createLog("Could not update SSH keys for VMID $vmid | Owner: {$username} | Error: {$update_cloudinit->errors}");
        return outputMessage("error", [["message", "Failed to regenerate cloudinit - ({$vmid}). Try again later"]], true);
    }
}

function createWebHosting($node, $username, $uuid, $user_password, $vmid, $vcpu, $sockets, $ram, $network, $template, $system_disk, $scsi_disk = null, $virtio_disk = null, $ide_disk = null, $sata_disk = null)
{
    $db_config = getDBConfig();
    $current_date = date("Y-m-d H:i:s");

    Request::Login(privilegeLogin());
    $nodes = new Nodes();
    $access = new Access();

    // get the template id
    $config = getDBConfig();
    $template_storage = json_decode($config["template_storage"], true);

    print_r($template_storage);
    $template_id = null;
    if (is_array($template_storage)) {
        foreach ($template_storage as $template_entry) {
            if (isset($template_entry["codename"]) && $template_entry["codename"] == $template) {
                $template_id = (int)$template_entry["vmid"];
                break;
            }
        }
    }
    if ($template_id !== null) {
        $template = $template_id;
    } else {
        outputMessage("error", [["message", "Could not find the specified template for the operating system provided."]], true);
    }

    // clone virtual machine for web-hosting
    $clone_vm_data = [
        'newid' => (int)$vmid,
        'name' => "{$db_config['brand_name']}-W{$vmid}",
        'full' => 1,
        'description' => "[{$db_config['brand_name']}] Web-hosting created on {$current_date} - UUID: {$uuid}",
    ];

    $clone_vm = $nodes->qemuClone($node, $template, $clone_vm_data);

    if (!$clone_vm->data) {
        outputMessage("error", [["message", "Could not clone virtual machine (for web-hosting) using the provided template."]], true);
    }

    waitForProxmox($nodes, $node, $clone_vm->data);

    // add storage to the system disk
    if ($system_disk > 3) {
        $new_size = (int)$system_disk - 3;
        $resize_data = [
            'disk' => 'scsi0',
            'size' => "+{$new_size}G"
        ];

        $resize_vm = $nodes->qemuResize($node, $vmid, $resize_data);
        waitForProxmox($nodes, $node, $resize_vm->data);
    }

    // vm configuration
    $vm_data = [
        'cores' => $vcpu,
        'sockets' => $sockets,
        'memory' => $ram,
        'ostype' => 'l26', // linux

        'agent' => 1,
        'ciuser' => 'debian',
        'cipassword' => $user_password,
        'cicustom' => "vendor=local:snippets/{$template}-web.yaml" // custom cloudinit configuration
    ];

    if ($network !== null) {
        $network_i = 0;
        foreach ($network as $network_face) {
            $vm_data["net{$network_i}"] = "virtio,bridge=$network_face";
            $network_i++;
        }
    }

    // get all types of storages
    $all_disks = [];

    if ($scsi_disk !== null) {
        $scsi_i = 1;
        foreach ($scsi_disk as $scsi) {
            $vm_data["scsi{$scsi_i}"] = $scsi;
            array_push($all_disks, "scsi{$scsi_i}");
            $scsi_i++;
        }
    }

    if ($virtio_disk !== null) {
        $virt_i = 0;
        foreach ($virtio_disk as $virtio) {
            $vm_data["virtio{$virt_i}"] = $virtio;
            array_push($all_disks, "virtio{$virt_i}");
            $virt_i++;
        }
    }

    if ($ide_disk != null) {
        $ide_i = 0;
        foreach ($ide_disk as $ide) {
            if ($ide_i == 2) {
                $ide_i++;
            }
            $vm_data["ide{$ide_i}"] = $ide;
            array_push($all_disks, "ide{$ide_i}");
            $ide_i++;
        }
    }

    if ($sata_disk != null) {
        $sata_i = 0;
        foreach ($sata_disk as $sata) {
            $vm_data["sata{$sata_i}"] = $sata;
            array_push($all_disks, "sata{$sata_i}");
            $sata_i++;
        }
    }

    $vm = $nodes->setQemuConfig($node, $vmid, $vm_data);
    if (isset($vm->errors) || empty($vm->data) && isset($vm->message)) {
        outputMessage("error", [["message", "Config failed: " . json_encode($vm)]], true);
    }

    // add permission for user
    $permissions = [
        'path' => "/vms/{$vmid}",
        'roles' => 'PVEVMUser',
        'users' => "{$username}@pve"
    ];
    $access->updateAcl($permissions);

    createLog("New Web Hosting created - (VMID: {$vmid}, UUID: {$uuid}) | vCPU: {$vcpu} - ({$sockets} sockets), RAM: {$ram}MB, Network Interface: {$network}, Template: {$template}, System Disk: {$system_disk}");
    return true;
}

function editOwner($vmid, $old_owner, $new_owner)
{
    Request::Login(privilegeLogin());
    $access = new Access();

    // remove old user permission
    $remove_permissions = [
        "path" => "/vms/{$vmid}",
        "roles" => "PVEVMUser",
        "users" => "{$old_owner}@pve",
        "delete" => 1
    ];

    $remove_result = $access->updateAcl($remove_permissions);
    if (isset($remove_result->errors)) {
        createLog("Could not edit owner for the VMID {$vmid} | Error: Error while removing Proxmox permissions ({$remove_result->errors}) | Old owner: {$old_owner}, New owner: {$new_owner}");
        outputMessage("error", [["message", "Error while removing Proxmox permissions"], ["error", $remove_result->errors]], true);
    }

    // add permission to the new user (owner)
    $add_permissions = [
        "path" => "/vms/{$vmid}",
        "roles" => "PVEVMUser",
        "users" => "{$new_owner}@pve"
    ];

    $add_result = $access->updateAcl($add_permissions);
    if (isset($add_result->errors)) {
        createLog("Could not edit owner for the VMID {$vmid} | Error: Error while granting Proxmox permissions ({$remove_result->errors}) | Old owner: {$old_owner}, New owner: {$new_owner}");
        outputMessage("error", [["message", "Error while granting Proxmox permissions"], ["error", $remove_result->errors]], true);
    } else {
        createLog("Successfully edited owner for the VMID {$vmid} | Old owner: {$old_owner}, New owner: {$new_owner}");
    }
}