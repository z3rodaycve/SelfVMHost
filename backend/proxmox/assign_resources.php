<?php
// if (!defined('is_backend')){
//     die('Direct access is not permitted.');
// }

require __DIR__ . '/../vendor/autoload.php';

define('is_backend', true);
require 'config.php';

use Proxmox\Request;
use Proxmox\Nodes;

function createVirtualMachine($node, $tokenid, $token_value, $username, $vmid, $vcpu, $sockets, $ram, $networkface, $scsi_disk = null, $virtio_disk = null, $ide_disk = null, $sata_disk = null)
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

    // get the last used VMID
    $vm_data = [
        'node' => $node,
        'vmid' => $vmid,
        'name' => "SelfVMHost-{$vmid}",
        'description' => "[SelfVMHost] Virtual Machine created on {$current_date}",

        'cores' => $vcpu,
        'sockets' => $sockets,
        'memory' => $ram,
        'ostype' => 'l26', // linux
        'boot' => 'order=ide2,scsi0',
        'net0' => "virtio,bridge={$networkface}",

        // disk types
        'ide2' => 'local:iso/debian-13.3.0.iso,media=cdrom', // custom ISO
        'scsi0' => $scsi_disk,
        // 'ide0' => $ide_disk,
        // 'sata0' => $sata_disk,
    ];

    if ($virtio_disk != null) {
        $vm_data['virtio0'] = $virtio_disk;
    }

    if ($ide_disk != null) {
        $vm_data['ide0'] = $ide_disk;
    }

    if ($sata_disk != null) {
        $vm_data['sata0'] = $sata_disk;
    }

    $vm = $nodes->createQemu($node, $vm_data);
    return $vm;
}
