<?php
// if (!defined('is_backend')){
//     die('Direct access is not permitted.');
// }

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require 'config.php';
require_once __DIR__ . '/../misc/misc.php';

use Proxmox\Request;
use Proxmox\Nodes;
use Proxmox\Access;

function createVirtualMachine($node, $tokenid, $token_value, $username, $uuid, $vmid, $vcpu, $sockets, $ram, $network, $iso, $scsi_disk = null, $virtio_disk = null, $ide_disk = null, $sata_disk = null)
{
    $current_date = date("Y-m-d H:i:s");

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
    $access = new Access();
    
    $config = getDBConfig();
    $iso_storage = json_decode($config["iso_storage"], true);
    if (isset($iso_storage[$iso])) {
        $iso = $iso_storage[$iso];
    } else {
        outputMessage("error", [["message", "Could not find specified ISO"]], true);
    }

    // get the last used VMID
    $vm_data = [
        'node' => $node,
        'vmid' => $vmid,
        'name' => "SelfVMHost-{$vmid}",
        'description' => "[SelfVMHost] Virtual Machine created on {$current_date} - UUID: {$uuid}",

        'cores' => $vcpu,
        'sockets' => $sockets,
        'memory' => $ram,
        'ostype' => 'l26', // linux
        'ide2' => $iso,
    ];

    if ($network !== null){
        $network_i = 0;
        foreach ($network as $network_face){
            $vm_data["net{$network_i}"] = "virtio,bridge=$network_face";
            $network_i++;
        }
    }
    
    // get all types of storages
    $all_disks = [];

    if ($scsi_disk !== null) {
        $scsi_i = 0;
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

    $boot_order = "order=ide2";
    foreach ($all_disks as $disk) {
        $boot_order .= ";{$disk}";
    }
    $vm_data["boot"] = $boot_order;
    $vm = $nodes->createQemu($node, $vm_data);

    // add permission for user
    $permissions = [
        'path' => "/vms/{$vmid}",
        'roles' => 'PVEVMUser',
        'users' => "{$username}@pve"
    ];
    $access->updateAcl($permissions);

    return $vm;
}