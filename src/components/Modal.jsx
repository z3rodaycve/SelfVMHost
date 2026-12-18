import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Loading from './Loading';

import { X } from 'lucide-react';
import { BadgeCheck } from 'lucide-react';
import { AtSign } from 'lucide-react';
import { Cog } from 'lucide-react';
import { Trash } from 'lucide-react';
import { Copy } from 'lucide-react';
import { RefreshCcw } from 'lucide-react';

import { convert_time } from '../time.js';

function Modal({ modal_type, data, id, onClose }) {
    const navigate = useNavigate();

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");
    const [modal, setModal] = useState(modal_type);

    // Hosting
    const [nodeinfo, setNodeInfo] = useState(null);
    const [service_status, setServiceStatus] = useState(null);

    // Virtual Machine / Web Hosting
    const [vm_vcpu, setVmVCPU] = useState('');
    const [vm_cpusocket, setVmCPUSocket] = useState('');
    const [vm_ram, setVmRAM] = useState('');
    const [vm_sys_storage, setVmSysStorage] = useState('');
    const [vm_network, setVmNetwork] = useState('');
    const [vm_os, setVmOS] = useState('');
    const [vm_assign, setVmAssign] = useState('');
    const [vm_friendlyname, setVmFriendlyName] = useState('');
    const [is_loading, setLoading] = useState(false);
    const [web_domain, setWebDomain] = useState('');
    const [machine_owner, setMachineOwner] = useState('');

    // Port Forwarding
    const [port_forward, setPortForward] = useState([]);
    const [port_to_forward, setPortToForward] = useState(22);
    const [url_to_forward, setUrlToForward] = useState('');
    let port_rows = [];

    // Resizing options for virtual machines / web hosting
    const [edit_mode, setEditMode] = useState(false);

    // Proxmox Configuration
    const [proxmoxnode_info, setProxmoxNodeInfo] = useState(null);
    const [proxmoxnetwork_stats, setProxmoxNetworkStats] = useState([]);
    const [proxmoxtemplate_stats, setProxmoxTemplateStats] = useState([]);
    const [webftp_endpoint, setWebFTPEndpoint] = useState('');
    const [phpmyadmin_endpoint, setPHPMyAdminEndpoint] = useState('');
    
    // Proxmox Service Templates
    const [template_name, setTemplateName] = useState('');
    const [template_codename, setTemplateCodeName] = useState('');
    const [template_vmid, setTemplateVMID] = useState('');

    // Brand/API Customization
    const [brand_name, setBrandName] = useState('');
    const [brand_logo, setBrandLogo] = useState('');
    const [whois_api, setWhoisAPI] = useState('');

    // Email Configuration
    const [opened_tab, setOpenedTab] = useState("mailtrap");
    const [mailtrap_api, setMailtrapAPI] = useState('');
    const [mailtrap_sender, setMailtrapSender] = useState('');
    const [smtp_host, setSMTPHost] = useState('');
    const [smtp_port, setSMTPPort] = useState('');
    const [smtp_username, setSMTPUsername] = useState('');
    const [smtp_password, setSMTPPassword] = useState('');

    // User
    const [username, setUserUsername] = useState('');
    const [useremail, setUserEmail] = useState('');

    // Tickets
    const [enable_tickets, setEnableTickets] = useState(true);
    const [max_tickets, setMaximumTickets] = useState(3);
    const [ticket_message, setTicketMessage] = useState('');
    const [ticket_id, setTicketID] = useState('');

    // Uptime
    const [show_cpu, setShowCPU] = useState(true);
    const [show_ram, setShowRAM] = useState(true);
    const [show_iodelay, setShowIODelay] = useState(true);
    const [show_network, setShowNetwork] = useState(true);

    // Logs
    const [logs, setLogs] = useState([]);
    const [log_retention, setLogRetention] = useState(0);

    let vm_index = 0;


    //                  Helper Functions
    async function setStatus(message) {
        showStatus(true);
        setStatusMessage(message);
        await sleep(3000);
        showStatus(false);
    }

    function saveToClipboard(data) {
        navigator.clipboard.writeText(data);
        setStatus("Successfully copied text.");
    }

    //                  Hosting Functions
    async function changeNodeInfo(service_type) {
        if (service_type == "create_vm" || service_type == "create_webhost") {
            const status_request = await fetch("/backend/services/get_nodeinfo.php", { credentials: "include" });
            const status_response = await status_request.json();

            if (status_response.status == "ok") {
                setNodeInfo(status_response);
            }
        } else {
            let uuid;
            if (service_type == "virtual_machines") {
                uuid = data.data.vms[id].vm_db.uuid;
            } else if (service_type == "web_hosting") {
                uuid = data.data.webhost[id].webhost_db.uuid;
            }

            const status_request = await fetch("/backend/services/get_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: service_type }), credentials: 'include' });
            const status_response = await status_request.json();

            if (status_response.status == "ok") {
                setNodeInfo(status_response.nodeinfo);
                setPortForward(status_response.data[0].forwarding);
            }
        }
    }

    async function changeStatus(service_type, action_type) {
        let uuid;
        if (service_type == "virtual_machines") {
            uuid = data.data.vms[id].vm_db.uuid;
        } else if (service_type == "web_hosting") {
            uuid = data.data.webhost[id].webhost_db.uuid;
        }
        setStatus("Performing action...");

        const base_request = await fetch("/backend/services/status.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: service_type, action_type: action_type }), credentials: 'include' });
        const base_response = await base_request.text();

        if (!base_response.trim()){
            return;
        }

        try {
            const base_json = JSON.parse(base_response);
            if (base_json?.message){
                setStatus(base_json.message);   
            }
        } catch {
            setStatus("Performing action...");
        }
    }

    async function getStatus(uuid, service_type) {
        const status_response = await fetch("/backend/services/services_overview.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: service_type }), credentials: "include" });
        const status_result = await status_response.json();
        if (status_result.status === "ok") {
            setServiceStatus(JSON.parse(status_result.service_status));
        }
    }

    async function createService(service_type) {
        const service_owner = vm_assign.length > 1 ? vm_assign : username;
        setLoading(true);

        if (vm_cpusocket.length == 0 || vm_cpusocket == 0) {
            setLoading(false);
            setStatus("Number of CPU sockets is required.");
            return;
        }

        let service_response;
        if (service_type == "web_hosting") {
            const friendly_name = web_domain.length > 1 ? web_domain : vm_friendlyname;
            service_response = await fetch("/backend/create_service.php", { method: "POST", body: new URLSearchParams({ service_owner: service_owner, service_type: service_type, vcpu: vm_vcpu, cpu_sockets: vm_cpusocket, ram_memory: vm_ram, network_face: vm_network, system_disk: vm_sys_storage, iso: vm_os, vm_friendlyname: friendly_name, domain_name: web_domain }), credentials: "include" });
        } else {
            service_response = await fetch("/backend/create_service.php", { method: "POST", body: new URLSearchParams({ service_owner: service_owner, service_type: service_type, vcpu: vm_vcpu, cpu_sockets: vm_cpusocket, ram_memory: vm_ram, network_face: vm_network, system_disk: vm_sys_storage, iso: vm_os, vm_friendlyname: vm_friendlyname }), credentials: "include" });
        }

        const service_result = await service_response.json();

        setLoading(false);
        if (service_result.status === "ok") {
            setStatus(`${service_result.message} (UUID: ${service_result.uuid})`);
        } else {
            setStatus(service_result.message);
        }
    }

    async function refreshWhoIS(uuid, domain) {
        const whois_response = await fetch("/backend/services/get_domain.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, domain: domain, action: "whois", save_res: true }), credentials: "include" });
        const whois_result = await whois_response.json();
        setStatus(whois_result.message);
    }

    async function editService(service_type, uuid, vmid) {
        let friendly_name;
        let domain = "";
        let owner = machine_owner;

        if (vm_friendlyname.length == 0) {
            if (service_type == "virtual_machines") {
                friendly_name = data.data.vms[id].vm_db.friendly_name;
            } else if (service_type == "web_hosting") {
                friendly_name = data.data.webhost[id].webhost_db.friendly_name;
            }
        } else {
            friendly_name = vm_friendlyname;
        }

        if (web_domain.length > 0) {
            domain = web_domain;
        }

        if (owner.length < 1) {
            if (service_type == "virtual_machines"){
                owner = data.data.vms[id].vm_db.owner;
            } else if (service_type == "web_hosting") {
                owner = data.data.webhost[id].webhost_db.owner;
            }
        }
        const edit_request = await fetch("/backend/services/edit_service.php", { method: "POST", body: new URLSearchParams({ service_type: service_type, uuid: uuid, vmid: vmid, friendly_name: friendly_name, vcpu: vm_vcpu, ram_memory: vm_ram, network_face: vm_network, system_disk: vm_sys_storage, domain: domain, owner: owner }), credentials: "include" });
        const edit_response = await edit_request.json();
        setStatus(edit_response.message);
    }

    //                  Proxmox Configuration Functions
    async function getServiceStatistics(network = '') {
        const stats_response = await fetch("/backend/services/service_statistics.php", { method: "POST", body: new URLSearchParams({ network_interface: network }), credentials: "include" });
        const stats_result = await stats_response.json();
        if (stats_result.status === "ok") {
            return stats_result.data;
        }
    }

    async function setServiceEndpoints() {
        const endpoints_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ webftp_endpoint: webftp_endpoint, phpmyadmin_endpoint: phpmyadmin_endpoint }), credentials: "include" });
        const endpoints_result = await endpoints_response.json();
        setStatus(endpoints_result.message);
    }

    async function createTemplate() {
        const template_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ template_name: template_name, template_codename: template_codename, template_vmid: template_vmid }), credentials: "include"});
        const template_result = await template_response.json();
        setStatus(template_result.message);
    }

    async function deleteTemplate(codename) {
        const template_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ template_delete: true, template_codename: codename }), credentials: "include"});
        const template_result = await template_response.json();
        setStatus(template_result.message);
    }

    async function getNodeInfo() {
        const node_response = await fetch("/backend/services/get_nodeinfo.php", { credentials: "include" });
        const node_result = await node_response.json();

        if (node_result.status === "ok") {
            setProxmoxNodeInfo(node_result);
            if (modal == "networking") {
                Object.entries(node_result.network).forEach(async ([interface_obj, network]) => {
                    proxmoxnetwork_stats[interface_obj] = await getServiceStatistics(network.interface);
                    setProxmoxNetworkStats({ ...proxmoxnetwork_stats });
                });
            } else if (modal == "service_templates" || modal == "create_vm" || modal == "create_webhost") {
                const template_response = await fetch("/backend/services/service_statistics.php", { method: "POST", body: new URLSearchParams({ service_templates: 1 }), credentials: "include" });
                const template_result = await template_response.json();
                if (template_result.status === "ok") {
                    const template_data = JSON.parse(template_result.data);
                    setProxmoxTemplateStats(template_data);
                    setVmOS(template_data.most_used || templates[0]?.codename); // if no template has statistics pick the first one
                    setPHPMyAdminEndpoint(template_data.phpmyadmin_endpoint);
                    setWebFTPEndpoint(template_data.webftp_endpoint);
                }
            }
        }
    }

    //                  Branding options
    async function getBrand() {
        const brand_response = await fetch("/backend/admin/customization.php", { credentials: "include" });
        const brand_result = await brand_response.json();

        if (brand_result.status === "ok") {
            const data = JSON.parse(brand_result.data);

            // Branding
            setBrandName(data.brand_name);
            setBrandLogo(data.brand_logo);

            // WhoIS API
            setWhoisAPI(data.whois_api);

            // Email Configuration
            setMailtrapAPI(data.mailtrap_api);
            setMailtrapSender(data.mailtrap_sender);
            setSMTPHost(data.smtp_host);
            setSMTPPort(data.smtp_port);
            setSMTPUsername(data.smtp_username);
        }
    }

    async function setBrand() {
        const setbrand_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ brand_name: brand_name, brand_logo: brand_logo, whois_api: whois_api }), credentials: "include" });
        const setbrand_result = await setbrand_response.json();
        setStatus(setbrand_result.message);
    }

    //                  Email configuration
    async function setEmailConfig() {
        let setemailcfg_response;
        if (mailtrap_api != '') {
            setemailcfg_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ mailtrap_api: mailtrap_api, mailtrap_sender: mailtrap_sender }), credentials: "include" });
        } else {
            setemailcfg_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ smtp_host: smtp_host, smtp_port: smtp_port, smtp_username: smtp_username, smtp_password: smtp_password }), credentials: "include" });
        }
        const setemailcfg_result = await setemailcfg_response.json();
        setStatus(setemailcfg_result.message);

        setMailtrapAPI('');
        setSMTPPassword('');
    }

    async function sendTestEmail() {
        const sendtest_response = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ test_email: true }), credentials: "include" });
        const sendtest_result = await sendtest_response.json();
        setStatus(sendtest_result.message);
    }

    //                  Port forwarding
    async function setPortForwarding(action, uuid) {
        const portforward_response = await fetch("/backend/services/enable_service.php", { method: "POST", body: new URLSearchParams({ action: action, uuid: uuid, port: port_to_forward, hostname: url_to_forward }), credentials: "include" });
        const portforward_result = await portforward_response.json();
        setStatus(portforward_result.message);
    }

    //                   User Functions
    async function createUser() {
        const createuser_request = await fetch("/backend/register.php", { method: "POST", body: new URLSearchParams({ username: username, email: useremail, tempcreate: 1 }) });
        const createuser_response = await createuser_request.json();
        setStatus(createuser_response.message);
    }

    async function banUser() {
        const banuser_request = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: 1, ban_user: data.data.users[id].username }), credentials: "include" });
        const banuser_response = await banuser_request.json();
        setStatus(banuser_response.message);
    }

    async function unbanUser() {
        const unbanuser_request = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: 1, unban_user: data.data.users[id].username }), credentials: "include" });
        const unbanuser_response = await unbanuser_request.json();
        setStatus(unbanuser_response.message);
    }

    async function resetUserPass() {
        const resetuserpass_request = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: 1, resetpass_user: data.data.users[id].username }), credentials: "include" });
        const resetuserpass_response = await resetuserpass_request.json();
        setStatus(resetuserpass_response.message);
    }

    //                  Tickets
    async function replyToTicket() {
        const reply_request = await fetch("/backend/tickets/ticket_reply.php", { method: "POST", body: new URLSearchParams({ message: ticket_message, id: id }), credentials: "include" });
        const reply_response = await reply_request.json();
        setStatus(reply_response.message);
    }

    async function getTicketConfiguration() {
        const config_response = await fetch("/backend/admin/customization.php", { credentials: "include" });
        const config_result = await config_response.json();

        if (config_result.status === "ok") {
            const data = JSON.parse(config_result.data);

            setMaximumTickets(data.ticket_limit);
            setEnableTickets(data.enable_tickets);
        }
    }

    async function setTicketConfiguration() {
        const ticketconfig_response = await fetch("/backend/admin/customization.php", { method: "POST", body: new URLSearchParams({ enable_tickets: enable_tickets, tickets_limit: max_tickets }), credentials: "include" });
        const ticketconfig_result = await ticketconfig_response.json();
        setStatus(ticketconfig_result.message);
    }

    //                  Uptime
    async function getUptimeConfig() {
        const config_request = await fetch("/backend/uptime.php", { method: "POST", body: new URLSearchParams({ check_config: true }), credentials: "include" });
        const config_response = await config_request.json();
        const uptime_config = JSON.parse(config_response.uptime_config);

        setShowCPU(uptime_config.enable_cpu);
        setShowRAM(uptime_config.enable_ram);
        setShowIODelay(uptime_config.enable_iodelay);
        setShowNetwork(uptime_config.enable_network);
    }

    async function changeUptimeConfig() {
        const config_request = await fetch("/backend/uptime.php", { method: "POST", body: new URLSearchParams({ enable_cpu: show_cpu, enable_ram: show_ram, enable_iodelay: show_iodelay, enable_network: show_network }), credentials: "include" });
        const config_response = await config_request.json();
        setStatus(config_response.message);
    }

    //                  Logs
    async function getLogs() {
        const logs_request = await fetch("/backend/admin/logs.php", { method: "GET", credentials: "include" });
        const logs_response = await logs_request.json();
        if (logs_response.status == "ok") {
            setLogRetention(logs_response.log_retention);
            setLogs(Array.isArray(logs_response.logs) ? logs_response.logs : logs_response.logs ? [logs_response.logs] : []);
        }
    }

    async function exportLogs() {
        const export_request = await fetch("/backend/admin/logs.php", { method: "POST", body: new URLSearchParams({ export_logs: true }), credentials: "include" });
        if (!export_request.ok) {
            setStatus("Failed to export logs.");
        }
        const blob = await export_request.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, "_blank").focus();
    }

    async function saveLogsConfiguration() {
        const logconfig_request = await fetch("/backend/admin/logs.php", { method: "POST", body: new URLSearchParams({ log_retention: log_retention }), credentials: "include" });
        const logconfig_result = await logconfig_request.json();

        if (logconfig_result.status) {
            setStatus(logconfig_result.message);
        }
    }

    useEffect(() => {
        switch (modal) {
            // Virtual machines
            case "vm_info":
                changeNodeInfo("virtual_machines");
                getStatus(data.data.vms[id].vm_db.uuid, "virtual_machines");
                break;

            case "create_vm":
                getNodeInfo();
                changeNodeInfo("create_vm");
                break;

            // Web-hosting
            case "webhost_info":
                changeNodeInfo("web_hosting");
                getStatus(data.data.webhost[id].webhost_db.uuid, "web_hosting");
                break;

            case "create_webhost":
                getNodeInfo();
                changeNodeInfo("create_webhost");
                break;

            // Proxmox Configuration
            case "storage":
            case "networking":
            case "service_templates":
                getNodeInfo();
                break;

            case "branding":
            case "email_config":
                getBrand();
                break;

            case "support_tickets":
                getTicketConfiguration();
                break;

            // Tickets
            case "reply_ticket":
                setTicketID(id);
                break;

            // Uptime
            case "uptime_config":
                getUptimeConfig();
                break;

            // Logs
            case "logs":
                getLogs();
                break;

            default:
                break;
        }
    }, [modal, id]);

    useEffect(() => {
        if (edit_mode) {
            if (modal == "vm_info") {
                document.getElementById("vm_config")?.scrollIntoView({ behavior: "smooth", block: "start" });
            } else if (modal == "webhost_info") {
                document.getElementById("web_config")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        }
    }, [edit_mode]);
    return (
        <>
            {/* User Modal */}
            {modal == "user_info" ? (<>
                <div class={`modal z-10 flex flex-col`}>
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw] max-w-400`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Details about user <b class="underline">{data.data.users[id].username}</b></h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-1">
                                {/* Banned Message */}
                                <div class={`${data.data.users[id].role == "banned" ? "block" : "hidden"} pb-5`}>
                                    <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                        <p>This account is banned.</p>
                                    </div>
                                </div>

                                <div class="flex items-center justify-between">
                                    <p>Username:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.users[id].username}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <p>Email:</p>
                                    <span class="flex gap-1 bg-(--darker-bg) px-2 rounded-xl">{data.data.users[id].email_verified == 1 ? (<BadgeCheck width="16" />) : ''}{data.data.users[id].email}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <p>2FA:</p>
                                    <span class="flex gap-1 bg-(--darker-bg) px-2 rounded-xl">{data.data.users[id]["2FA"] != "" ? (<BadgeCheck width="16" />) : (<X width="16" />)}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <p>Date of registration:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.users[id].registry_date)}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <p>Last login date:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.users[id].lastlogin_date)}</span>
                                </div>
                                <div class="flex flex-col items-start">
                                    <p>Services:</p>
                                    <div className={`${(Object.entries(data.data.vms).filter(([k, vm_obj]) => vm_obj.vm_db.owner === id).length + Object.entries(data.data.webhost).filter(([k, webhost_obj]) => webhost_obj.webhost_db.owner === id).length) == 0 ? "hidden" : "flex"} self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)`}>
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Identifier</th>
                                                    <th>Product</th>
                                                    <th>Details</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Virtual Machines */}
                                                {(() => {
                                                    if (data) {
                                                        let vm_rows = [];

                                                        Object.entries(data.data.vms).filter(([vm_row, vm_obj]) => vm_obj.vm_db.owner === id).forEach(([vm_row, vm_obj]) => {
                                                            vm_rows.push(
                                                                <tr key={vm_index} className="max-sm:text-sm">
                                                                    <td>{vm_obj.vm_db.uuid}</td>
                                                                    <td>Virtual Machine</td>
                                                                    <td>{vm_obj.vm_data.vcpus}vCPU, {Math.round(vm_obj.vm_data.installed_memory / 1000)}GB RAM, {Math.floor(vm_obj.vm_data.storage_space / 1000)}GB storage</td>
                                                                </tr>
                                                            );

                                                            vm_index++;
                                                        });

                                                        return vm_rows;
                                                    }
                                                })()}

                                                {/* Web Hosting */}
                                                {(() => {
                                                    if (data) {
                                                        let webhost_rows = [];

                                                        Object.entries(data.data.webhost).filter(([webhost_row, webhost_obj]) => webhost_obj.webhost_db.owner === id).forEach(([webhost_row, webhost_obj]) => {
                                                            webhost_rows.push(
                                                                <tr key={vm_index} className="max-sm:text-sm">
                                                                    <td>{webhost_obj.webhost_db.uuid}</td>
                                                                    <td>Web Hosting</td>
                                                                    <td>{webhost_obj.webhost_data.vcpus}vCPU, {Math.round(webhost_obj.webhost_data.installed_memory / 1000)}GB RAM, {Math.floor(webhost_obj.webhost_data.storage_space / 1000)}GB storage</td>
                                                                </tr>
                                                            );

                                                            vm_index++;
                                                        });

                                                        return webhost_rows;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                    <span class={`text-current/80 ${(Object.entries(data.data.vms).filter(([k, vm_obj]) => vm_obj.vm_db.owner === id).length + Object.entries(data.data.webhost).filter(([k, webhost_obj]) => webhost_obj.webhost_db.owner === id).length) == 0 ? "block" : "hidden"}`}>No services owned by {data.data.users[id].username}</span>
                                </div>
                                <div class="flex flex-col gap-2 my-2">
                                    <button onClick={resetUserPass}>Reset user password</button>
                                    {data.data.users[id].role == "banned" ? (<button onClick={unbanUser}>Unban User</button>) : (<button onClick={banUser}>Ban User</button>)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/* Virtual Machine Modal */}
            {modal == "vm_info" ? (
                <>
                    {!service_status ? (<Loading text="Loading data about virtual machine." />) : (<>
                        <div class="modal z-10 flex flex-col">
                            {/* Status Message */}
                            <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                    <p>{status_message}</p>
                                </div>
                            </div>
                            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                    <div class="flex justify-start">
                                        <h2>Info: Virtual Machine - <b class="underline">{data.data.vms[id].vm_db.uuid}</b></h2>
                                    </div>
                                    <button class="circle" onClick={onClose}><X width="18" /></button>
                                </div>
                                <div class="h-2"></div>
                                <div class="overflow-y-auto max-h-125">
                                    <div class="bg-(--main-bg) rounded-xl p-4">
                                        <div class="flex flex-col gap-1 max-sm:gap-2">
                                            <div class="flex items-center justify-between mb-2 max-sm:flex-col">
                                                <p>Status:</p>
                                                <span class="flex items-center gap-2 opacity-80">
                                                    {service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}
                                                </span>
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Friendly Name:</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_db.friendly_name}</span>
                                                </>) : (
                                                    <><input type="text" class="w-40 text-center" placeholder={data.data.vms[id].vm_db.friendly_name} onChange={(e) => setVmFriendlyName(e.target.value)} /></>
                                                )}
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Proxmox VMID:</p>
                                                <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_db.proxmox_vmid}</span>
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Date of creation:</p>
                                                <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.vms[id].vm_db.date_of_creation)}</span>
                                            </div>

                                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                                <h2 class="font-semibold" id="vm_config">VM Configuration:</h2>
                                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Procesor (vCPU):</p>
                                                    {!edit_mode ? (<>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_data.vcpus}vCPU</span>
                                                    </>) : (
                                                        <><input type="number" class="w-10 text-center" placeholder={data.data.vms[id].vm_data.vcpus} onChange={(e) => setVmVCPU(e.target.value)} /></>
                                                    )}
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Installed memory (RAM):</p>
                                                    {!edit_mode ? (<>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{Math.round(data.data.vms[id].vm_data.installed_memory / 1000)} GB</span>
                                                    </>) : (
                                                        <><input type="number" class="w-25 text-center" placeholder={data.data.vms[id].vm_data.installed_memory + " MB"} onChange={(e) => setVmRAM(e.target.value)} /></>
                                                    )}
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Installed storage:</p>
                                                    {!edit_mode ? (<>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{Math.floor(data.data.vms[id].vm_data.storage_space / 1000)} GB</span>
                                                    </>) : (
                                                        <>
                                                            <div class="flex gap-2 items-center">
                                                                <small>Resize storage by:</small>
                                                                <input type="number" class="w-25 text-center" placeholder="1240 MB" onChange={(e) => setVmSysStorage(e.target.value)} />
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Network Interface/s:</p>
                                                    {!edit_mode ? (<>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_db.network}</span>
                                                    </>) : (
                                                        <><input type="text" class="w-25 text-center" placeholder={data.data.vms[id].vm_db.network} onChange={(e) => setVmNetwork(e.target.value)} /></>
                                                    )}
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Installed OS:</p>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_db.os_name}</span>
                                                </div>
                                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                            </div>

                                            {nodeinfo ? (<>
                                                <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                                    <h2 class="font-semibold">Additional Info:</h2>
                                                    <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                                    <div class="flex items-center justify-between max-sm:flex-col">
                                                        <p>Procesor Usage (CPU):</p>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{nodeinfo.cpu_usage}%</span>
                                                    </div>
                                                    <div class="flex items-center justify-between max-sm:flex-col">
                                                        <p>Network used (since last run):</p>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{nodeinfo.network_in + nodeinfo.network_out}MB</span>
                                                    </div>
                                                    <div class="flex items-center justify-between max-sm:flex-col">
                                                        <p>Port Forwarding:</p>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.vms[id].vm_db.allow_portforwarding == 0 ? 'No' : 'Yes'}</span>
                                                    </div>
                                                    <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                                </div>
                                            </>) : ''}

                                            {/* Port Forwarding */}
                                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                                <h2 class="font-semibold" id="vm_config">Port Forwarding:</h2>
                                                <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                                <table class="border border-(--main-border) mb-5">
                                                    <thead>
                                                        <tr>
                                                            <th>URL</th>
                                                            <th>Port</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(() => {
                                                            if (port_forward) {
                                                                Object.entries(port_forward).forEach(([port_ind, port_obj]) => {
                                                                    port_rows.push(
                                                                        <tr key={port_ind} className="max-sm:text-xs">
                                                                            <td class="flex items-center gap-2 cursor-pointer" onClick={() => saveToClipboard(port_obj.url)}>{(port_obj.url).substring(0, 10)}...{(port_obj.url).substring((port_obj.url).length, ((port_obj.url).length) - 20)}<Copy class="w-4" /></td>
                                                                            <td>{port_obj.port}</td>
                                                                        </tr>
                                                                    );
                                                                });

                                                                if (port_rows.length == 0) {
                                                                    return (<>
                                                                        <tr class="flex">
                                                                            <td>No port forwarding on this service.</td>
                                                                        </tr>
                                                                    </>);
                                                                } else {
                                                                    return port_rows;
                                                                }
                                                            }
                                                        })()}
                                                    </tbody>
                                                </table>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Port to be forwarded:</p>
                                                    <input type="number" class="w-15 text-center" placeholder={port_to_forward} onChange={(e) => setPortToForward(e.target.value)} />
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Forward URL <small>(without domain)</small>:</p>
                                                    <input type="text" class="w-60 text-center" placeholder="service-01129" onChange={(e) => setUrlToForward(e.target.value)} />
                                                </div>
                                                <button onClick={() => setPortForwarding("add", data.data.vms[id].vm_db.uuid)}>Add port forwarding</button>
                                                <button class={`${port_rows.length == 0 ? 'hidden' : 'block'}`} onClick={() => setPortForwarding("remove", data.data.vms[id].vm_db.uuid)}>Remove port forwarding</button>
                                                <small class="text-current/80">To disable port forwarding, enter the port number you want to remove.</small>
                                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                            </div>

                                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                                <h2 class="font-semibold">Owner Information:</h2>
                                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Machine Owner:</p>
                                                    {!edit_mode ? (<>
                                                        <span class="bg-(--darker-bg) px-2 rounded-xl">@{data.data.vms[id].vm_db.owner}</span>
                                                    </>) : (
                                                        <><input type="text" class="w-25 text-center" placeholder={data.data.vms[id].vm_db.owner} onChange={(e) => setMachineOwner(e.target.value)} /></>
                                                    )}
                                                </div>
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Date of registration:</p>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.users[data.data.vms[id].vm_db.owner].registry_date)}</span>
                                                </div>
                                                {edit_mode ? (<>
                                                    <button class="mt-2" onClick={() => editService("virtual_machines", data.data.vms[id].vm_db.uuid, data.data.vms[id].vm_db.proxmox_vmid)}>Save changes</button>
                                                </>) : ''}
                                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                            </div>

                                            <div class="flex flex-col gap-2 mb-5">
                                                <button onClick={() => changeStatus("virtual_machines", "start")}>Power on VM</button>
                                                <button onClick={() => changeStatus("virtual_machines", "shutdown")}>Power off VM</button>
                                                <button onClick={() => changeStatus("virtual_machines", "force_stop")}>Force power off VM</button>
                                                <button onClick={() => changeStatus("virtual_machines", "reboot")}>Restart VM</button>
                                            </div>

                                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                                <div class="flex gap-2">
                                                    <button class="flex items-center w-fit gap-2" onClick={() => setEditMode(!edit_mode)}><Cog /><small>Edit Service</small></button>
                                                    <button class="flex items-center w-fit gap-2" onClick={() => changeStatus("virtual_machines", "delete")}><Trash /><small>Delete Service</small></button>
                                                </div>
                                                <small class="text-current/70">Be aware that delete destroys all data inside of the virtual machine.</small>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>)}
                </>) : ''}

            {/* Web Hosting Modal */}
            {modal == "webhost_info" ? (<>
                {!service_status ? (<Loading text="Loading data about virtual machine." />) : (<>
                    <div class="modal z-10 flex flex-col">
                        {/* Status Message */}
                        <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                            <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                <p>{status_message}</p>
                            </div>
                        </div>
                        <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                            <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                <div class="flex justify-start">
                                    <h2>Info: Web Hosting - <b class="underline">{data.data.webhost[id].webhost_db.uuid}</b></h2>
                                </div>
                                <button class="circle" onClick={onClose}><X width="18" /></button>
                            </div>
                            <div class="h-2"></div>
                            <div class="overflow-y-auto max-h-125">
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-1 max-sm:gap-2">
                                        <div class="flex items-center justify-between mb-2 max-sm:flex-col">
                                            <p>Status:</p>
                                            <span class="flex items-center gap-2 opacity-80">
                                                {service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}
                                            </span>
                                        </div>
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Friendly Name:</p>
                                            {!edit_mode ? (<>
                                                <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.webhost[id].webhost_db.friendly_name}</span>
                                            </>) : (
                                                <><input type="text" class="w-40 text-center" placeholder={data.data.webhost[id].webhost_db.friendly_name} onChange={(e) => setVmFriendlyName(e.target.value)} /></>
                                            )}
                                        </div>
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>(VM) Proxmox VMID:</p>
                                            <span class="bg-(--darker-bg) px-2 rounded-xl">{id}</span>
                                        </div>
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Date of creation:</p>
                                            <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.webhost[id].webhost_db.date_of_creation)}</span>
                                        </div>

                                        <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                            <h2 class="font-semibold" id="web_config">Website Configuration:</h2>
                                            <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Domain Name:</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{(data.data.webhost[id].webhost_db.domain_name).length > 1 ? data.data.webhost[id].webhost_db.domain_name : "Not set"}</span>
                                                </>) : (
                                                    <><input type="text" class="w-30 text-center" placeholder={data.data.webhost[id].webhost_db.domain_name} onChange={(e) => setWebDomain(e.target.value)} /></>
                                                )}
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Domain Registrar:</p>
                                                <span class="flex items-center gap-2 bg-(--darker-bg) px-2 rounded-xl">{(data.data.webhost[id].webhost_db.domain_registrar).length > 1 ? data.data.webhost[id].webhost_db.domain_registrar : "-"}<button class="flex items-center gap-2 w-fit" onClick={() => refreshWhoIS(data.data.webhost[id].webhost_db.uuid, data.data.webhost[id].webhost_db.domain_name)}><RefreshCcw class="w-4.5" /></button></span>
                                            </div>

                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Procesor (CPU):</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{data.data.webhost[id].webhost_data.vcpus}vCPU</span>
                                                </>) : (
                                                    <><input type="number" class="w-30 text-center" placeholder={data.data.webhost[id].webhost_data.vcpus} onChange={(e) => setVmVCPU(e.target.value)} /></>
                                                )}
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Installed memory (RAM):</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{Math.round(data.data.webhost[id].webhost_data.installed_memory / 1000)} GB</span>
                                                </>) : (
                                                    <><input type="number" class="w-30 text-center" placeholder={Math.round(data.data.webhost[id].webhost_data.installed_memory) + "MB"} onChange={(e) => setVmRAM(e.target.value)} /></>
                                                )}
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Installed storage:</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">{Math.floor(data.data.webhost[id].webhost_data.storage_space / 1000)} GB</span>
                                                </>) : (
                                                    <>
                                                        <div class="flex gap-2 items-center">
                                                            <small>Resize storage by:</small>
                                                            <input type="number" class="w-25 text-center" placeholder="1240 MB" onChange={(e) => setVmSysStorage(e.target.value)} />
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                            <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                        </div>

                                        <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                            <h2 class="font-semibold">Owner Information:</h2>
                                            <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Web-hosting Owner:</p>
                                                {!edit_mode ? (<>
                                                    <span class="bg-(--darker-bg) px-2 rounded-xl">@{data.data.webhost[id].webhost_db.owner}</span>
                                                </>) : (
                                                    <><input type="text" class="w-25 text-center" placeholder={data.data.webhost[id].webhost_db.owner} onChange={(e) => setMachineOwner(e.target.value)} /></>
                                                )}
                                            </div>
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Date of registration:</p>
                                                <span class="bg-(--darker-bg) px-2 rounded-xl">{convert_time(data.data.users[data.data.webhost[id].webhost_db.owner].registry_date)}</span>
                                            </div>
                                            {edit_mode ? (<>
                                                <button class="mt-2" onClick={() => editService("web_hosting", data.data.webhost[id].webhost_db.uuid, id)}>Save changes</button>
                                            </>) : ''}
                                            <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                        </div>

                                        <div class="flex flex-col gap-2 mb-5">
                                            <button onClick={() => changeStatus("web_hosting", "shutdown")}>Power off hosting</button>
                                            <button onClick={() => changeStatus("web_hosting", "force_stop")}>Force power off hosting</button>
                                            <button onClick={() => changeStatus("web_hosting", "reboot")}>Restart hosting</button>
                                        </div>

                                        <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                            <div class="flex gap-2">
                                                <button class="flex items-center w-fit gap-2" onClick={() => setEditMode(!edit_mode)}><Cog /><small>Edit Service</small></button>
                                                <button class="flex items-center w-fit gap-2" onClick={() => changeStatus("web_hosting", "delete")}><Trash /><small>Delete Service</small></button>
                                            </div>
                                            <small class="text-current/70">Be aware that delete destroys all web-hosting data.</small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>)}
            </>) : ''}

            {/* Create User Modal */}
            {modal == "create_user" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Create a new user</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="overflow-y-auto max-h-125">
                            <div class="bg-(--main-bg) rounded-xl p-4">
                                <div class="flex flex-col gap-2 max-sm:gap-3">
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>Username:</p>
                                        <input type="text" name="username" placeholder="admin" onChange={(e) => setUserUsername(e.target.value)} />
                                    </div>
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>E-mail:</p>
                                        <input type="email" placeholder="admin@example.com" onChange={(e) => setUserEmail(e.target.value)} />
                                    </div>
                                    <small>A temporary password will be sent to the user's email.</small>

                                    <div class="flex flex-col gap-2 my-5">
                                        <button onClick={createUser}>Create User</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/* Create Virtual Machines Modal */}
            {modal == "create_vm" ? (<>
                {!nodeinfo ? (<Loading text="Loading resources." />) : (<>
                    <div class="modal z-10 flex flex-col">
                        {/* Status Message */}
                        <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                            <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                <p>{status_message}</p>
                            </div>
                        </div>
                        <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                            <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                <div class="flex justify-start">
                                    <h2>Create a virtual machine</h2>
                                </div>
                                <button class="circle" onClick={onClose}><X width="18" /></button>
                            </div>
                            <div class="h-2"></div>
                            <div class="overflow-y-auto overflow-x-hidden max-h-125">
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-2 max-sm:gap-3">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Friendly Name:</p>
                                            <input type="text" name="friendlyname" placeholder="MyVirtualMachine" value={vm_friendlyname} onChange={(e) => setVmFriendlyName(e.target.value)} />
                                        </div>

                                        <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                            <h2 class="font-semibold">VM Configuration:</h2>
                                            <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Procesor (CPU):</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="vcpu" class="w-8 text-center" placeholder="1" value={vm_vcpu} onChange={(e) => setVmVCPU(e.target.value)} />
                                                        <small>vCPU</small>
                                                    </div>
                                                </div>
                                                <small class="flex justify-end max-sm:justify-center mt-2">Total of {nodeinfo.node_info.cpu[0].vcpus} vCPU</small>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>CPU Sockets:</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="cpu_sockets" class="w-8 text-center" placeholder="1" value={vm_cpusocket} onChange={(e) => setVmCPUSocket(e.target.value)} />
                                                        <small>x</small>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Installed memory (RAM):</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="ram" class="w-18 text-center" placeholder="1024" value={vm_ram} onChange={(e) => setVmRAM(e.target.value)} />
                                                        <small>MB</small>
                                                    </div>
                                                </div>
                                                <small class="flex justify-end max-sm:justify-center mt-2">Available {nodeinfo.node_info.available_memory}GB RAM ({nodeinfo.node_info.total_memory}GB installed)</small>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>System storage disk:</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="system_storage" class="w-18 text-center" placeholder="5" value={vm_sys_storage} onChange={(e) => setVmSysStorage(e.target.value)} />
                                                        <small>GB</small>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* <div class="flex flex-col items-center gap-3 justify-between mb-5">
                                            <div class="flex flex-col gap-2 self-start">
                                                <p>System Storage:</p>
                                                <div class="flex gap-2">
                                                    <input type="text" placeholder="Storage Name" class="w-36 text-center" />
                                                    <div class="flex gap-2 items-center">
                                                        <input type="text" placeholder="16" class="w-16 text-center" value={vm_storage} onChange={(e) => setVmStorage(e.target.value)} /><small>GB</small>
                                                    </div>
                                                </div>
                                                <div className="flex overflow-x-auto rounded-lg border border-(--main-border) max-sm:max-w-60">
                                                    <table>
                                                        <thead>
                                                            <tr>
                                                                <th>Disk type</th>
                                                                <th>Storage name</th>
                                                                <th>Available</th>
                                                                <th>Total</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {(() => {
                                                                if (nodeinfo) {
                                                                    let storage_rows = [];
                                                                    let storage_index = 0;

                                                                    Object.entries(nodeinfo.storage).forEach(([storage, storage_obj]) => {
                                                                        storage_rows.push(
                                                                            <tr key={storage_index} className="max-sm:text-sm">
                                                                                <td>{storage_obj.disk_type}</td>
                                                                                <td>{storage_obj.storage_name}</td>
                                                                                <td>{Math.round(storage_obj.available_gib > 1000 ? storage_obj.available_gib / 1000 : storage_obj.available_gib)}{storage_obj.available_gib > 1000 ? 'TB' : 'GB'}</td>
                                                                                <td>{Math.round(storage_obj.total_gib > 1000 ? storage_obj.total_gib / 1000 : storage_obj.total_gib)}{storage_obj.total_gib > 1000 ? 'TB' : 'GB'}</td>
                                                                            </tr>
                                                                        );
                                                                        storage_index++;
                                                                    });

                                                                    return storage_rows;
                                                                }
                                                            })()}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div> */}

                                            <div class="flex flex-col items-center gap-3 justify-between">
                                                <div class="flex flex-col gap-2 self-start">
                                                    <p>Network uplink:</p>
                                                    <input type="text" placeholder="Interface" class="w-24 text-center" value={vm_network} onChange={(e) => setVmNetwork(e.target.value)} />
                                                    <div className="flex overflow-x-auto rounded-lg border border-(--main-border) max-sm:max-w-60">
                                                        <table>
                                                            <thead>
                                                                <tr>
                                                                    <th>Interface</th>
                                                                    <th>Gateway</th>
                                                                    <th>CIDR</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {(() => {
                                                                    if (nodeinfo) {
                                                                        let network_rows = [];
                                                                        let network_index = 0;

                                                                        Object.entries(nodeinfo.network).forEach(([network, network_obj]) => {
                                                                            network_rows.push(
                                                                                <tr key={network_index} className="max-sm:text-sm">
                                                                                    <td>{network_obj.interface}</td>
                                                                                    <td>{network_obj.network_gateway}</td>
                                                                                    <td>{network_obj.cidr}</td>
                                                                                </tr>
                                                                            );
                                                                            network_index++;
                                                                        });

                                                                        return network_rows;
                                                                    }
                                                                })()}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="my-4">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>OS:</p>
                                                    <div class="flex items-center gap-3">
                                                        {proxmoxtemplate_stats.templates && Object.entries(JSON.parse(proxmoxtemplate_stats.templates)).reduce((os, [key, template]) => {
                                                            os.push(
                                                                <div key={template.vmid} className="flex items-center gap-3">
                                                                    <input type="radio" id={template.codename} name="vm_os" value={template.codename} checked={vm_os == template.codename} onChange={(e) => setVmOS(e.target.value)}/>
                                                                    <label htmlFor={template.codename}>{template.display_name}</label>
                                                                </div>
                                                            );

                                                            return os;
                                                        }, [])}
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                        </div>

                                        <div class="mb-2">
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Assign to:</p>
                                                <div class="flex items-center gap-2 ">
                                                    <input type="text" name="username" class="w-48 text-center" placeholder="username" value={vm_assign} onChange={(e) => setVmAssign(e.target.value)} />
                                                </div>
                                            </div>
                                        </div>

                                        <div class="flex flex-col gap-2 my-5">
                                            <small class={`${is_loading ? "block" : "hidden"}`}>Performing action...</small>
                                            <button onClick={() => createService("virtual_machines")}>Create virtual machine</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>)}
            </>) : ''}

            {/* Create Web Hosting Modal */}
            {modal == "create_webhost" ? (<>
                {!nodeinfo ? (<Loading text="Loading resources." />) : (<>
                    <div class="modal z-10 flex flex-col">
                        {/* Status Message */}
                        <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                            <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                <p>{status_message}</p>
                            </div>
                        </div>
                        <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                            <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                <div class="flex justify-start">
                                    <h2>Create new website hosting</h2>
                                </div>
                                <button class="circle" onClick={onClose}><X width="18" /></button>
                            </div>
                            <div class="h-2"></div>
                            <div class="overflow-y-auto overflow-x-hidden max-h-125">
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-2 max-sm:gap-3">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Domain:</p>
                                            <input type="text" name="domain" placeholder="mywebsite.com" value={web_domain} onChange={(e) => setWebDomain(e.target.value)} />
                                        </div>

                                        <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                            <h2 class="font-semibold">Website Configuration:</h2>
                                            <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Procesor (CPU):</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="vcpu" class="w-8 text-center" placeholder="1" value={vm_vcpu} onChange={(e) => setVmVCPU(e.target.value)} />
                                                        <small>vCPU</small>
                                                    </div>
                                                </div>
                                                <small class="flex justify-end max-sm:justify-center mt-2">Total of {nodeinfo.node_info.cpu[0].vcpus} vCPU</small>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>CPU Sockets:</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="cpu_sockets" class="w-8 text-center" placeholder="1" value={vm_cpusocket} onChange={(e) => setVmCPUSocket(e.target.value)} />
                                                        <small>x</small>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Installed memory (RAM):</p>
                                                    <div class="flex items-center gap-2 ">
                                                        <input type="text" name="ram" class="w-18 text-center" placeholder="1024" value={vm_ram} onChange={(e) => setVmRAM(e.target.value)} />
                                                        <small>MB</small>
                                                    </div>
                                                </div>
                                                <small class="flex justify-end max-sm:justify-center mt-2">Available {nodeinfo.node_info.available_memory}GB RAM ({nodeinfo.node_info.total_memory}GB installed)</small>
                                            </div>

                                            <div class="mb-2">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>Web Storage (System):</p>
                                                    <div class="flex items-center gap-2">
                                                        <input type="text" name="system_storage" class="w-18 text-center" placeholder="5" value={vm_sys_storage} onChange={(e) => setVmSysStorage(e.target.value)} />
                                                        <small>GB</small>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="flex flex-col items-center gap-3 justify-between">
                                                <div class="flex flex-col gap-2 self-start">
                                                    <p>Network uplink:</p>
                                                    <input type="text" placeholder="Interface" class="w-24 text-center" value={vm_network} onChange={(e) => setVmNetwork(e.target.value)} />
                                                    <div className="flex overflow-x-auto rounded-lg border border-(--main-border) max-sm:max-w-60">
                                                        <table>
                                                            <thead>
                                                                <tr>
                                                                    <th>Interface</th>
                                                                    <th>Gateway</th>
                                                                    <th>CIDR</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {(() => {
                                                                    if (nodeinfo) {
                                                                        let network_rows = [];
                                                                        let network_index = 0;

                                                                        Object.entries(nodeinfo.network).forEach(([network, network_obj]) => {
                                                                            network_rows.push(
                                                                                <tr key={network_index} className="max-sm:text-sm">
                                                                                    <td>{network_obj.interface}</td>
                                                                                    <td>{network_obj.network_gateway}</td>
                                                                                    <td>{network_obj.cidr}</td>
                                                                                </tr>
                                                                            );
                                                                            network_index++;
                                                                        });

                                                                        return network_rows;
                                                                    }
                                                                })()}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="my-4">
                                                <div class="flex items-center justify-between max-sm:flex-col">
                                                    <p>OS:</p>
                                                    <div class="flex items-center gap-3">
                                                        {proxmoxtemplate_stats.templates && Object.entries(JSON.parse(proxmoxtemplate_stats.templates)).reduce((os, [key, template]) => {
                                                            os.push(
                                                                <div key={template.vmid} className="flex items-center gap-3">
                                                                    <input type="radio" id={template.codename} name="vm_os" value={template.codename} checked={vm_os == template.codename} onChange={(e) => setVmOS(e.target.value)}/>
                                                                    <label htmlFor={template.codename}>{template.display_name}</label>
                                                                </div>
                                                            );

                                                            return os;
                                                        }, [])}
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                        </div>

                                        <div class="mb-2">
                                            <div class="flex items-center justify-between max-sm:flex-col">
                                                <p>Assign to:</p>
                                                <div class="flex items-center gap-2 ">
                                                    <input type="text" name="username" class="w-48 text-center" placeholder="username" value={vm_assign} onChange={(e) => setVmAssign(e.target.value)} />
                                                </div>
                                            </div>
                                        </div>
                                        <div class="flex flex-col gap-2 my-5">
                                            <small class={`${is_loading ? "block" : "hidden"}`}>Performing action...</small>
                                            <button onClick={() => createService("web_hosting")}>Create website hosting</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>)}
            </>) : ''}

            {/* Web Hosting Setup */}
            {modal == "setup_webhost" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>How to setup web-hosting?</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="overflow-y-auto max-h-125">
                            <div class="bg-(--main-bg) rounded-xl p-4">
                                <div class="flex flex-col gap-1 max-sm:gap-2">
                                    <div class="mb-2">
                                        <p>To connect your domain to your web-hosting, we need to connect your domain with Cloudflare nameservers.</p>
                                        <div class="my-5">
                                            <p>Open a <a class="link cursor-pointer" onClick={() => navigate('/tickets')}>support ticket</a> to connect your domain.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div></>) : ''}

            {/*                        Proxmox Configuration                      */}

            {/* Storage */}
            {modal == "storage" ? (<>
                {!proxmoxnode_info ? (<Loading text="Loading your Proxmox storage data." />) : (
                    <>
                        <div class="modal z-10 flex flex-col">
                            {/* Status Message */}
                            <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                    <p>{status_message}</p>
                                </div>
                            </div>
                            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                    <div class="flex justify-start">
                                        <h2>Storage Options</h2>
                                    </div>
                                    <button class="circle" onClick={onClose}><X width="18" /></button>
                                </div>
                                <div class="h-2"></div>
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-1">
                                        <div class="flex items-center justify-between">
                                            <p>Available Storage:</p>
                                            {(() => {
                                                const total_gb = proxmoxnode_info.storage.reduce((sum, item) => sum + item.total_gb, 0);
                                                const total_available_gb = proxmoxnode_info.storage.reduce((sum, item) => sum + item.available_gb, 0);

                                                return (<span class="bg-(--darker-bg) px-2 rounded-xl">{Math.floor(total_available_gb, 2) > 1000 ? `${Math.floor(total_available_gb / 1000, 2)} TB` : `${Math.floor(total_available_gb, 2)} GB`} ({Math.floor((total_available_gb / total_gb) * 100)}%)</span>);
                                            })()}
                                        </div>

                                        <div class="flex items-center justify-between">
                                            <p>Total Installed Storage:</p>
                                            {(() => {
                                                const total_gb = proxmoxnode_info.storage.reduce((sum, item) => sum + item.total_gb, 0);

                                                return (<span class="bg-(--darker-bg) px-2 rounded-xl">{Math.floor(total_gb, 2) > 1000 ? `${Math.floor(total_gb / 1000, 2)} TB` : `${Math.floor(total_gb, 2)} GB`}</span>);
                                            })()}
                                        </div>

                                        <div class="flex-col mt-2 items-start">
                                            <p>Disks:</p>
                                            <div className="flex self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Disk Type</th>
                                                            <th>Storage Name</th>
                                                            <th>Total GB</th>
                                                            <th>Available GB</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(() => {
                                                            if (proxmoxnode_info) {
                                                                let disk_rows = [];

                                                                Object.entries(proxmoxnode_info.storage).forEach(([disk_obj]) => {
                                                                    disk_rows.push(
                                                                        <tr key={disk_obj} className="max-sm:text-sm">
                                                                            <td>{proxmoxnode_info.storage[disk_obj].disk_type}</td>
                                                                            <td>{proxmoxnode_info.storage[disk_obj].storage_name}</td>
                                                                            <td>{Math.floor(proxmoxnode_info.storage[disk_obj].total_gb, 2)}</td>
                                                                            <td>{Math.floor(proxmoxnode_info.storage[disk_obj].available_gb, 2)}</td>
                                                                        </tr>
                                                                    );
                                                                });

                                                                return disk_rows;
                                                            }
                                                        })()}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </>) : ''}


            {/* Networking */}
            {modal == "networking" ? (<>
                {!proxmoxnode_info ? (<Loading text="Loading your Proxmox networking interfaces." />) : (
                    <>
                        <div class="modal z-10 flex flex-col">
                            {/* Status Message */}
                            <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                    <p>{status_message}</p>
                                </div>
                            </div>
                            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                    <div class="flex justify-start">
                                        <h2>Networking Options</h2>
                                    </div>
                                    <button class="circle" onClick={onClose}><X width="18" /></button>
                                </div>
                                <div class="h-2"></div>
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-1">
                                        <div class="flex items-center justify-between">
                                            <p>Total Interfaces:</p>
                                            <span class="bg-(--darker-bg) px-2 rounded-xl">{proxmoxnode_info.network.length}</span>
                                        </div>

                                        <div class="flex flex-col mt-2 items-start">
                                            <p>Interfaces:</p>
                                            <div className="flex self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Interface</th>
                                                            <th>Network Gateway</th>
                                                            <th>IP Address</th>
                                                            <th>CIDR</th>
                                                            <th>Used</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(() => {
                                                            if (proxmoxnode_info) {
                                                                let interface_rows = [];

                                                                Object.entries(proxmoxnode_info.network).forEach(([interface_obj]) => {
                                                                    interface_rows.push(
                                                                        <tr key={interface_obj} className="max-sm:text-sm">
                                                                            <td>{proxmoxnode_info.network[interface_obj].interface}</td>
                                                                            <td>{proxmoxnode_info.network[interface_obj].network_gateway}</td>
                                                                            <td>{proxmoxnode_info.network[interface_obj].ip_address}</td>
                                                                            <td>{proxmoxnode_info.network[interface_obj].cidr}</td>
                                                                            <td><a class="link cursor-pointer">{proxmoxnetwork_stats[interface_obj] ? proxmoxnetwork_stats[interface_obj].used_count : ''}</a></td>
                                                                        </tr>
                                                                    );
                                                                });

                                                                return interface_rows;
                                                            }
                                                        })()}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </>) : ''}

            {/* Service Templates */}
            {modal == "service_templates" ? (<>
                {!proxmoxtemplate_stats?.templates ? (<Loading text="Loading your Proxmox service templates." />) : (
                    <>
                        <div class="modal z-10 flex flex-col">
                            {/* Status Message */}
                            <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                    <p>{status_message}</p>
                                </div>
                            </div>
                            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                    <div class="flex justify-start">
                                        <h2>Service Templates</h2>
                                    </div>
                                    <button class="circle" onClick={onClose}><X width="18" /></button>
                                </div>
                                <div class="h-2"></div>

                                {/* Endpoints (WebFTP, PHPMyAdmin) */}
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-2">
                                        <div class="flex items-start justify-between flex-col">
                                            <p>WebFTP endpoint:</p>
                                            <input type="text" className="w-full" placeholder="https://webftp.domain.com" value={webftp_endpoint} onChange={(e) => setWebFTPEndpoint(e.target.value)} />
                                        </div>

                                        <div class="flex items-start justify-between flex-col">
                                            <p>PHPMyAdmin endpoint:</p>
                                            <input type="text" className="w-full" placeholder="https://phpmyadmin.domain.com" value={phpmyadmin_endpoint} onChange={(e) => setPHPMyAdminEndpoint(e.target.value)} />
                                        </div>

                                        <button onClick={setServiceEndpoints}>Save changes</button>
                                    </div>
                                </div>
                                <div class="h-2"></div>

                                {/* Templates */}
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-1">
                                        <div class="flex items-center justify-between max-sm:flex-col max-sm:gap-2">
                                            <p>Most used template:</p>
                                            <span class="bg-(--darker-bg) px-2 rounded-xl">{proxmoxtemplate_stats.most_used ? `${proxmoxtemplate_stats.most_used} (${proxmoxtemplate_stats.most_used_count})` : "No usage statistics yet."}</span>
                                        </div>

                                        <div class="flex flex-col mt-2 items-start">
                                            <p>Templates:</p>
                                            <div className="flex self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Template Name</th>
                                                            <th>Proxmox VMID</th>
                                                            <th>Total uses</th>
                                                            <th>Options</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(() => {
                                                            if (proxmoxtemplate_stats) {
                                                                let template_rows = [];

                                                                Object.entries(JSON.parse(proxmoxtemplate_stats.templates)).forEach(([id, template]) => {
                                                                    template_rows.push(
                                                                        <tr key={template.codename} className="max-sm:text-sm">
                                                                            <td>{template.display_name}</td>
                                                                            <td>{template.vmid}</td>
                                                                            <td><a class="link cursor-pointer">{proxmoxtemplate_stats.most_used == template.codename ? `${proxmoxtemplate_stats.most_used_count}x` : "0x"}</a></td>
                                                                            <td className="flex gap-2"><button onClick={() => deleteTemplate(template.codename)}>Remove</button></td>
                                                                        </tr>
                                                                    );
                                                                });
                                                                return template_rows;
                                                            }
                                                        })()}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                        <div className="h-0.5 bg-current/10 mt-5 mb-10">
                                            <small className="text-current/20">Create a new template</small>
                                        </div>
                                        <div className="flex flex-col gap-2.5">
                                            <div>
                                                <p>Template Name</p>
                                                <input className="w-full" type="text" placeholder="Debian 13" value={template_name} onChange={(e) => setTemplateName(e.target.value)}/>
                                            </div>
                                            <div>
                                                <p>Template Codename</p>
                                                <input className="w-full" type="text" placeholder="debian13" value={template_codename} onChange={(e) => setTemplateCodeName(e.target.value)}/>
                                                <small className="text-current/40">Internal name for the template</small>
                                            </div>
                                            <div>
                                                <p>Template VMID</p>
                                                <input className="w-full" type="number" placeholder="1000" value={template_vmid} onChange={(e) => setTemplateVMID(e.target.value)}/>
                                            </div>
                                            <button onClick={createTemplate}>Create a new template</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

            </>) : ''}

            {/*                         UI Configuration                      */}

            {/* Branding */}
            {modal == "branding" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Branding/API</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex items-center justify-between">
                                    <p>Panel Name:</p>
                                    <input type="text" name="panelname" value={brand_name} onChange={(e) => setBrandName(e.target.value)} />
                                </div>

                                <div class="flex items-center justify-between">
                                    <p>Logo:</p>
                                    <input type="text" name="logo" value={brand_logo} onChange={(e) => setBrandLogo(e.target.value)} />
                                </div>
                                <small class="self-end">(leave empty for text-only logo)</small>

                                <div class="flex items-center justify-between">
                                    <p>WHOIS API (who.is):</p>
                                    <input type="text" name="whois_api" value={whois_api} onChange={(e) => setWhoisAPI(e.target.value)} />
                                </div>

                                <div class="flex flex-col gap-2 my-5">
                                    <button onClick={setBrand}>Save changes</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/* Email Configuration */}
            {modal == "email_config" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Email Configuration</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div>
                                    <h3>Email provider:</h3>
                                    <div class="flex max-sm:flex-col gap-5">
                                        <div class="flex flex-col mt-2 gap-1 items-center" onClick={() => setOpenedTab("mailtrap")}>
                                            <button class="w-fit"><img src="https://avatars.githubusercontent.com/u/228706481?s=280&v=4" alt="Mailtrap.io" class="w-10 rounded-lg" /></button>
                                            <small class="flex items-center gap-1">{mailtrap_api != "" ? (<><BadgeCheck class="w-3" /></>) : ''}Mailtrap.io</small>
                                        </div>
                                        <div class="flex flex-col mt-2 gap-1 items-center" onClick={() => setOpenedTab("smtp")}>
                                            <button class="w-fit"><AtSign class="h-10 w-10" /></button>
                                            <small class="flex items-center gap-1">{smtp_host != "" ? (<><BadgeCheck class="w-3" /></>) : ''}SMTP</small>
                                        </div>
                                    </div>
                                </div>

                                <div class={`${opened_tab == "mailtrap" ? 'flex flex-col gap-2' : 'hidden'}`}>
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>Mailtrap.io API Token:</p>
                                        <input type="text" name="api_token" value={mailtrap_api} onChange={(e) => setMailtrapAPI(e.target.value)} />
                                    </div>

                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>Mailtrap.io Email Sender:</p>
                                        <input type="text" name="api_sender" value={mailtrap_sender} onChange={(e) => setMailtrapSender(e.target.value)} />
                                    </div>
                                </div>

                                <div class={`${opened_tab == "smtp" ? 'flex flex-col gap-2' : 'hidden'}`}>
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>SMTP Host:</p>
                                        <input type="text" name="smtp_host" value={smtp_host} onChange={(e) => setSMTPHost(e.target.value)} />
                                    </div>

                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>SMTP Port:</p>
                                        <input type="number" name="smtp_port" value={smtp_port} onChange={(e) => setSMTPPort(e.target.value)} />
                                    </div>

                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>SMTP Username:</p>
                                        <input type="text" name="smtp_username" value={smtp_username} onChange={(e) => setSMTPUsername(e.target.value)} />
                                    </div>

                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>SMTP Password:</p>
                                        <input type="text" name="smtp_password" value={smtp_password} onChange={(e) => setSMTPPassword(e.target.value)} />
                                    </div>
                                </div>

                                <div class="flex flex-col gap-2 my-5">
                                    <button onClick={setEmailConfig}>Save changes</button>
                                    <button onClick={sendTestEmail}>Send test email</button>
                                    <button>Edit mail templates</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}


            {/*                         Help                      */}
            {/* Ticket options configuration */}
            {modal == "support_tickets" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw] max-w-400`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Support Tickets</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Enable tickets:</p>
                                    <div class="flex items-center gap-3">
                                        <input type="radio" id="ticket_status" name="ticket_status" value="yes" checked={enable_tickets} onChange={(e) => setEnableTickets(true)} />
                                        <label htmlFor="ticket_status">Yes</label>

                                        <input type="radio" id="ticket_status" name="ticket_status" value="no" checked={!enable_tickets} onChange={(e) => setEnableTickets(false)} />
                                        <label htmlFor="ticket_status">No</label>
                                    </div>
                                </div>
                            </div>

                            <div class="flex flex-col my-5 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Ticket Limits:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                <div class="flex items-center mb-2 justify-between max-sm:flex-col">
                                    <p>Max. tickets per user:</p>
                                    <div class="flex items-center gap-2 ">
                                        <input type="text" name="max_tickets" class="w-8 text-center" placeholder="3" value={max_tickets} onChange={(e) => setMaximumTickets(e.target.value)} />
                                        <small>x</small>
                                    </div>
                                </div>
                            </div>

                            <div class="flex flex-col gap-2 my-5">
                                <button onClick={setTicketConfiguration}>Save changes</button>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/* Reply to ticket */}
            {modal == "reply_ticket" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw] max-w-400`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Reply to ticket #{ticket_id}</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex flex-col gap-2.5">
                                    <p>Message:</p>
                                    <textarea type="text" placeholder="Hello, ..." value={ticket_message} onChange={(e) => setTicketMessage(e.target.value)} />
                                </div>

                                <div class="flex flex-col gap-2 my-5">
                                    <button onClick={replyToTicket}>Reply to ticket</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/* Uptime configuration*/}
            {modal == "uptime_config" ? (<>
                <div class="modal z-10 flex flex-col">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw] max-w-400`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                        <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                            <div class="flex justify-start">
                                <h2>Uptime configuration</h2>
                            </div>
                            <button class="circle" onClick={onClose}><X width="18" /></button>
                        </div>
                        <div class="h-2"></div>
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">User permissions:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                <div class="flex items-center mb-2 justify-between max-sm:flex-col">
                                    <p>Show CPU usage:</p>
                                    <div class="flex items-center gap-2 ">
                                        <div class="flex items-center gap-3">
                                            <input type="radio" id="cpu_usage" name="cpu_usage" value="yes" checked={show_cpu} onChange={(e) => setShowCPU(true)} />
                                            <label htmlFor="cpu_usage">Yes</label>

                                            <input type="radio" id="cpu_usage" name="cpu_usage" value="no" checked={!show_cpu} onChange={(e) => setShowCPU(false)} />
                                            <label htmlFor="cpu_usage">No</label>
                                        </div>
                                    </div>
                                </div>

                                <div class="flex items-center mb-2 justify-between max-sm:flex-col">
                                    <p>Show Memory (RAM) usage:</p>
                                    <div class="flex items-center gap-2 ">
                                        <div class="flex items-center gap-3">
                                            <input type="radio" id="ram_usage" name="ram_usage" value="yes" checked={show_ram} onChange={(e) => setShowRAM(true)} />
                                            <label htmlFor="ram_usage">Yes</label>

                                            <input type="radio" id="ram_usage" name="ram_usage" value="no" checked={!show_ram} onChange={(e) => setShowRAM(false)} />
                                            <label htmlFor="ram_usage">No</label>
                                        </div>
                                    </div>
                                </div>

                                <div class="flex items-center mb-2 justify-between max-sm:flex-col">
                                    <p>Show IO delay:</p>
                                    <div class="flex items-center gap-2 ">
                                        <div class="flex items-center gap-3">
                                            <input type="radio" id="io_delay" name="io_delay" value="yes" checked={show_iodelay} onChange={(e) => setShowIODelay(true)} />
                                            <label htmlFor="io_delay">Yes</label>

                                            <input type="radio" id="io_delay" name="io_delay" value="no" checked={!show_iodelay} onChange={(e) => setShowIODelay(false)} />
                                            <label htmlFor="io_delay">No</label>
                                        </div>
                                    </div>
                                </div>

                                <div class="flex items-center mb-2 justify-between max-sm:flex-col">
                                    <p>Show live network traffic:</p>
                                    <div class="flex items-center gap-2 ">
                                        <div class="flex items-center gap-3">
                                            <input type="radio" id="show_network" name="show_network" value="yes" checked={show_network} onChange={(e) => setShowNetwork(true)} />
                                            <label htmlFor="show_network">Yes</label>

                                            <input type="radio" id="show_network" name="show_network" value="no" checked={!show_network} onChange={(e) => setShowNetwork(false)} />
                                            <label htmlFor="show_network">No</label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="flex flex-col gap-2 my-5">
                                <button onClick={changeUptimeConfig}>Save changes</button>
                            </div>
                        </div>
                    </div>
                </div>
            </>) : ''}

            {/*                         Misc                      */}
            {/* Logs */}
            {modal == "logs" ? (<>
                {!logs ? (<Loading text="Loading your logs." />) : (
                    <>
                        <div class="modal z-10 flex flex-col">
                            {/* Status Message */}
                            <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                    <p>{status_message}</p>
                                </div>
                            </div>
                            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                                    <div class="flex justify-start">
                                        <h2>Logs</h2>
                                    </div>
                                    <button class="circle" onClick={onClose}><X width="18" /></button>
                                </div>
                                <div class="h-2"></div>
                                <div class="bg-(--main-bg) rounded-xl p-4">
                                    <div class="flex flex-col gap-1">
                                        <div class="flex items-center justify-between max-sm:flex-col max-sm:gap-2">
                                            <p>Total logs since last 24 hours:</p>
                                            <span class="bg-(--darker-bg) px-2 rounded-xl">{Object.entries(logs).length}</span>
                                        </div>
                                        <div class="flex items-center justify-between max-sm:flex-col max-sm:gap-2">
                                            <p>Log Retention Period:</p>
                                            <div class="flex items-center gap-2">
                                                <input class="text-center w-16" type="number" placeholder="24" value={log_retention} onChange={(e) => setLogRetention(e.target.value)} />
                                                <small>hour/s</small>
                                            </div>
                                        </div>

                                        <div class="flex flex-col mt-2 items-start">
                                            <p>Logs:</p>
                                            <div className="flex self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Log Date</th>
                                                            <th>Description</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {(() => {
                                                            if (logs.length > 0) {
                                                                let logs_rows = [];

                                                                Object.entries(logs).slice(-10).forEach(([key, log]) => {
                                                                    logs_rows.push(
                                                                        <tr key={key} className="max-sm:text-sm">
                                                                            <td>{log.log_date}</td>
                                                                            <td>{(log.log_data).slice(0, 25)}...</td>
                                                                        </tr>
                                                                    );
                                                                });

                                                                return logs_rows;
                                                            } else {
                                                                return (<><p class="text-current/80 p-2.5">No logs last 24 hours.</p></>);
                                                            }
                                                        })()}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                        <button class="my-2" onClick={exportLogs}>Export logs</button>
                                        <button onClick={saveLogsConfiguration}>Save changes</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

            </>) : ''}
        </>
    );
}

export default Modal