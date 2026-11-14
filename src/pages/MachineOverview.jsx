import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';
import ServiceStatus from '../components/ServiceStatus.jsx';

import { ChevronLeft } from 'lucide-react';
import { Cog } from 'lucide-react';
import { ChevronDown } from 'lucide-react';
import { Copy } from 'lucide-react';

function MachineOverview() {
    const navigate = useNavigate();

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");

    // options tabs
    const [tab_opened, setTabOpen] = useState();
    const [tab, setTab] = useState("overview");

    const { uuid } = useParams(); // uuid parameter from url
    const username = UseCheckSession(); // check for session
    const [machine_data, setMachineData] = useState([]);
    const [service_status, setServiceStatus] = useState([]);
    const [port_forward, setPortForward] = useState([]);

    const [console_command, setConsoleCommand] = useState('');
    const [console_response, setConsoleResponse] = useState('');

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


    async function getMachineOverview(uuid) {
        const services_response = await fetch("http://localhost/selfvmhost/backend/services/get_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: 'virtual_machines' }), credentials: "include" });
        const services_result = await services_response.json();
        if (services_result.status === "ok") {
            setMachineData(services_result.data[0]);
            setServiceStatus(services_result.service_status);
            setPortForward(services_result.data[0].forwarding);
        } else {
            setServiceStatus("error");
        }
    }

    async function enableService(uuid) {
        const service_response = await fetch("http://localhost/selfvmhost/backend/services/enable_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid }), credentials: "include" })
        const service_result = await service_response.json();
        if (service_result.status == "ok") {
            const access_url = service_result.access;
            const portforward_data = [
                {
                    "port": 22,
                    "url": access_url
                }
            ];
            setPortForward(portforward_data);
            setStatus(service_result.message);
        } else {
            setStatus(service_result.message);
        }
    }

    async function sendCommand(uuid, command) {
        const array_command = JSON.stringify(command.trim().split(/\s+/));

        const command_response = await fetch("http://localhost/selfvmhost/backend/services/console.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, command: array_command }), credentials: "include" })
        const command_result = await command_response.json();
        if (command_result.status == "ok") {
            if (command_result.exitcode == 0) {
                const pre_element = document.createElement("pre");
                pre_element.textContent = `#vm> ${command_result.stdout}`;

                document.getElementById("console").replaceChildren(pre_element);
            } else {
                setConsoleResponse(`#vm> ${command_result.stderr}`);
            }
        } else {
            setStatus(command_result.message);
        }
    }

    useEffect(() => {
        if (uuid.length === 36) {
            getMachineOverview(uuid);
        }
    }, [uuid]);

    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="services" username={username} />
                <div class="flex flex-col justify-center gap-15 mt-15">
                    <div class="flex items-center gap-3 ml-5 mt-10" onClick={() => navigate('/dashboard')}>
                        <button><ChevronLeft width="32" /></button>
                        <span class="opacity-50">Go back</span>
                    </div>
                    {uuid.length === 36
                        ? (
                            <>
                                {service_status.length == 0 ?
                                    (<>
                                        <div class="mx-5 pt-5 px-5 pb-2 bg-(--main-bg) border border-(--main-border) rounded-lg">
                                            <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                                                <div class="loader"></div>
                                                <p>Loading your virtual machine.</p>
                                            </div>
                                            <small class="flex justify-end text-current/40">UUID: {uuid}</small>
                                        </div>
                                    </>)
                                    : service_status == "error" ? (<>
                                        <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                            <p>Could not find machine with the provided UUID.</p>
                                            <p>Try again later.</p>
                                        </div>
                                    </>) : (<>
                                        <div class="mx-5">
                                            {/* Status Message */}
                                            <div class={`${show_status ? "block" : "hidden"} my-5`}>
                                                <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                                                    <p>{status_message}</p>
                                                </div>
                                            </div>

                                            <div class="flex flex-col gap-5">
                                                <div>
                                                    <a class="flex items-center gap-2 underline underline-offset-2 cursor-pointer select-none" onClick={() => setTabOpen(!tab_opened)}><Cog width="16" />VM Options<ChevronDown width="16" /></a>
                                                    <div class={`justify-center ${tab_opened ? "flex" : "hidden"}`}>
                                                        <div class="flex justify-around w-full rounded-2xl bg-[#432818] border border-[#BB9457] mt-5 p-1.5 max-sm:flex-col max-sm:rounded-4xl">
                                                            <a class={`nav_btn ${tab == "overview" ? "selected" : ""}`} onClick={() => setTab("overview")}>Overview</a>
                                                            <a class={`nav_btn ${tab == "vnc" ? "selected" : ""}`} onClick={() => setTab("vnc")}>VNC</a>
                                                            <a class={`nav_btn ${tab == "portforward" ? "selected" : ""}`} onClick={() => setTab("portforward")}>Port Forwarding</a>
                                                            <a class={`nav_btn ${tab == "file_manager" ? "selected" : ""}`} onClick={() => setTab("file_manager")}>File Manager</a>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                                    {/* Overview */}
                                                    <div class={`container ${tab == "overview" ? "" : "hidden"}`}>
                                                        <p class="font-bold mb-2">{machine_data.friendly_name}</p>
                                                        <div class="flex gap-2 max-sm:flex-col max-sm:text-center">
                                                            <span class="tag">{machine_data.vcpus} vCPU</span>
                                                            <span class="tag">{Math.floor(machine_data.installed_memory / 1000)} GB RAM</span>
                                                            <span class="tag">{Math.floor(machine_data.storage_space / 1000)} GB STORAGE</span>
                                                        </div>

                                                        <div class="flex justify-between items-center mt-4">
                                                            <span>Status:</span>
                                                            <span class="flex items-center gap-2 opacity-80">{service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}</span>
                                                        </div>

                                                        <div class="flex justify-between items-center gap-5">
                                                            <span>SSH connection:</span>
                                                            <span class="flex items-center gap-2 opacity-80">{port_forward.find(entry => entry.port == 22)?.url ? (<><span class="flex items-center gap-2 bg-(--darker-bg) cursor-pointer" onClick={() => saveToClipboard(port_forward.find(entry => entry.port == 22)?.url)}>{(port_forward.find(entry => entry.port == 22)?.url).substring(0, 25)}...<Copy class="cursor-pointer w-4" /></span></>) : (<><button onClick={() => enableService(uuid)}>Enable SSH</button></>)}</span>
                                                        </div>

                                                        {/* VM Statistics */}
                                                        <div class={`my-5 ${service_status.cpu_usage == 0 ? 'hidden' : 'flex flex-col'}`}>
                                                            <div class="flex justify-between items-center">
                                                                <span>Total uptime:</span>
                                                                <span class="flex items-center gap-2 opacity-80">{service_status.uptime > 3600 ? `${(Math.round(service_status.uptime / 3600))} hr` : service_status.uptime > 86400 ? `${(Math.round(service_status.uptime / 86400))} day/s` : `${Math.round(service_status.uptime / 60)} minute/s`}</span>
                                                            </div>

                                                            <div class="flex justify-between items-center">
                                                                <span>CPU usage:</span>
                                                                <span class="flex items-center gap-2 opacity-80">{Math.round(service_status.cpu_usage * 100)}%</span>
                                                            </div>

                                                            <div class="flex justify-between items-center">
                                                                <span>Memory (RAM) usage:</span>
                                                                <span class="flex items-center gap-2 opacity-80">{service_status.memory_usage > 10 ** 9 ? `${(Math.round(service_status.memory_usage / 10 ** 9))} GB` : `${(Math.round(service_status.memory_usage / 10 ** 6))} MB`}</span>
                                                            </div>

                                                            <div class="flex justify-between items-center">
                                                                <span>Network usage:</span>
                                                                <span class="flex items-center gap-2 opacity-80">{service_status.total_network > 10 ** 12 ? `${(Math.round(service_status.total_network / 10 ** 12))} TB` : service_status.total_network > 10 ** 9 ? `${(Math.round(service_status.total_network / 10 ** 9))} GB` : `${(Math.round(service_status.total_network / 10 ** 6))} MB`}</span>
                                                            </div>
                                                        </div>

                                                        <div class="flex gap-1 flex-col w-fit mb-5">
                                                            <p>Actions: </p>
                                                            <ServiceStatus service_status={service_status} machine_data={machine_data} />
                                                        </div>

                                                        <div>
                                                            <div class="w-full h-px bg-[#764922] mb-2 rounded-full"></div>
                                                            <p>Console:</p>
                                                            <div class={`${service_status.status === "stopped" ? "" : "justify-end"} console`}>
                                                                <span class="console_text" id="console">{service_status.status === "stopped" ? 'Start your virtual machine to view the console output.' : console_response}</span>
                                                                <div class={`${service_status.status === "stopped" ? "hidden" : "flex"} gap-2 w-full mt-5`}>
                                                                    <input type="text" class="w-full" name="command" placeholder="whoami" value={console_command} onChange={(e) => setConsoleCommand(e.target.value)} />
                                                                    <button onClick={() => sendCommand(uuid, console_command)}>Send</button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* VNC */}
                                                    <div class={`container ${tab == "vnc" ? "" : "hidden"}`}>
                                                        <p class="font-bold mb-2">VNC</p>
                                                        <div class="flex gap-2 items-center mt-4">
                                                            <button>Reset VNC password</button>
                                                            <span class="font-sm">This setting requires restart in order to take effect.</span>
                                                        </div>

                                                        <div class="console"></div>
                                                    </div>

                                                    {/* Port Forwarding */}
                                                    <div class={`container ${tab == "portforward" ? "" : "hidden"}`}>
                                                        <p class="font-bold mb-2">Port Forwarding</p>
                                                        <div class="flex gap-2 justify-center items-center mt-4">
                                                            <div>
                                                                <div class={`${port_forward.length < 1 ? "hidden" : "flex"} justify-center gap-10 mr-5`}>
                                                                    <span>Domain</span>
                                                                    <span>Port</span>
                                                                </div>
                                                                <span class={`${Object.keys(port_forward).length > 0 ? "hidden" : "flex"} text-current/90`}>No port-forwarding entries yet.</span>

                                                                <div class="flex flex-col items-center gap-2">
                                                                    {/* System Port Forwarding */}
                                                                    {(() => {
                                                                        if (port_forward) {
                                                                            let port_rows = [];

                                                                            Object.entries(port_forward).forEach(([port_ind, port_obj]) => {
                                                                                port_rows.push(
                                                                                    <div class="flex gap-2" key={port_ind}>
                                                                                        <input class="noshadow" type="text" value={port_obj.url} disabled></input>
                                                                                        <input class="noshadow" type="text" value={port_obj.port} disabled></input>
                                                                                    </div>
                                                                                );
                                                                            });

                                                                            return port_rows;
                                                                        }
                                                                    })()}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* File Manager */}
                                                    <div class={`container ${tab == "file_manager" ? "" : "hidden"}`}>
                                                        <p class="font-bold mb-2">File Manager</p>
                                                        <div class="flex gap-2 items-center mt-4">
                                                            <button>Open file manager</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </>)}
                            </>)
                        : (<>
                            <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                <p>Could not find machine with the provided UUID.</p>
                                <p>Try again later.</p>
                            </div>
                        </>)}
                </div>
            </div>
        </>
    )
}

export default MachineOverview