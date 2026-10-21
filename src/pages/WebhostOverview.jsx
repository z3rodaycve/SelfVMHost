import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';
import ServiceStatus from '../components/ServiceStatus.jsx';

import { ChevronLeft } from 'lucide-react';
import { Cog } from 'lucide-react';
import { ChevronDown } from "lucide-react";
import { Plus } from "lucide-react";
import { Minus } from "lucide-react";

function WebhostOverview() {
    const navigate = useNavigate();

    // webhost options tabs
    const [tab_opened, setTabOpen] = useState();
    const [tab, setTab] = useState("overview");

    const { uuid } = useParams(); // uuid parameter from url
    const username = UseCheckSession(); // check for session
    const [webhost_data, setWebhostData] = useState([]);
    const [service_status, setServiceStatus] = useState([]);

    async function getWebhostOverview(uuid) {
        const services_response = await fetch("http://localhost/selfvmhost/backend/services/get_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: 'web_hosting' }), credentials: "include" });
        const services_result = await services_response.json();
        if (services_result.status === "ok") {
            setWebhostData(services_result.data[0]);
            console.log(services_result.data[0]);
            setServiceStatus(services_result.service_status);
        }
    }

    useEffect(() => {
        if (uuid.length === 36) {
            getWebhostOverview(uuid);
        }
    }, [uuid]);

    return (<>
        <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
            <TopBar selected="services" />

            <div class="flex flex-col justify-center gap-15 mt-15">
                <div class="flex items-center gap-3 ml-5 mt-10" onClick={() => navigate('/dashboard')}>
                    <button><ChevronLeft width="32" /></button>
                    <span class="opacity-50">Go back</span>
                </div>
                {uuid.length === 36 ? (<>
                    {service_status.length == 0 ?
                        (<>
                            <div class="mx-5 pt-5 px-5 pb-2 bg-(--main-bg) border border-(--main-border) rounded-lg">
                                <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                                    <div class="loader"></div>
                                    <p>Loading your virtual machine.</p>
                                </div>
                                <small class="flex justify-end text-current/40">UUID: {uuid}</small>
                            </div>
                        </>) : (<>
                            <div class="mx-5">
                                <div class="flex flex-col gap-5">
                                    <div>
                                        <a class="flex items-center gap-2 underline underline-offset-2 cursor-pointer" onClick={() => setTabOpen(!tab_opened)}><Cog width="16" />Website Options<ChevronDown width="16" /></a>
                                        <div class={`justify-center ${tab_opened ? "flex" : "hidden"}`}>
                                            <div class="flex justify-around w-full rounded-2xl bg-[#432818] border border-[#BB9457] mt-5 p-1.5 max-sm:flex-col max-sm:rounded-4xl">
                                                <a class={`nav_btn ${tab == "overview" ? "selected" : ""}`} onClick={() => setTab("overview")}>Overview</a>
                                                <a class={`nav_btn ${tab == "mysql" ? "selected" : ""}`} onClick={() => setTab("mysql")}>MySQL databases</a>
                                                <a class={`nav_btn ${tab == "webftp" ? "selected" : ""}`} onClick={() => setTab("webftp")}>FTP</a>
                                                <a class={`nav_btn ${tab == "tunnel_settings" ? "selected" : ""}`} onClick={() => setTab("tunnel_settings")}>Tunnel Settings</a>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                        {/* Overview */}
                                        <div class={`container ${tab == "overview" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">Web Hosting for <a class="link" href={webhost_data.domain_name}>{webhost_data.domain_name}</a></p>
                                            <div class="flex gap-2 text-center max-sm:flex-col">
                                                <span class="tag">{Math.floor(webhost_data.storage_space / 1000)} GB STORAGE</span>
                                                <span class="tag">UNLIMITED BANDWIDTH</span>
                                            </div>
                                            <div class="flex flex-col mt-4">
                                                <div class="flex justify-between items-center">
                                                    <span>Status:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}</span>
                                                </div>
                                                {/* <div class="flex justify-between items-center">
                                        <span>Disk Space left:</span>
                                        <span class="flex items-center gap-2 opacity-80">{webhost_data.available_space != 0 ? `${webhost_data.available_space}Mb` : '-'}</span>
                                    </div> */}
                                                <div class="flex justify-between items-center">
                                                    <span>Domain registrar:</span>
                                                    <span class="flex items-center gap-2 opacity-80">GoDomain Corp.</span>
                                                </div>
                                            </div>

                                            {/* VM Statistics */}
                                            <div class={`my-5 ${service_status.cpu_usage == 0 ? 'hidden' : 'flex'}`}>
                                                <div class="flex justify-between items-center">
                                                    <span>Total uptime:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.uptime > 3600 ? `${(Math.round(service_status.uptime / 3600))} hr` : service_status.uptime > 86400 ? `${(Math.round(service_status.uptime / 86400))} day/s` : `${Math.round(service_status.uptime / 60)} minute/s`}</span>
                                                </div>

                                                <div class="flex justify-between items-center">
                                                    <span>Network usage:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.total_network > 10 ** 12 ? `${(Math.round(service_status.total_network / 10 ** 12))} TB` : service_status.total_network > 10 ** 9 ? `${(Math.round(service_status.total_network / 10 ** 9))} GB` : `${(Math.round(service_status.total_network / 10 ** 6))} MB`}</span>
                                                </div>
                                            </div>

                                            <div class="flex gap-1 flex-col mb-5">
                                                <p>Actions: </p>
                                                <div class="flex gap-2 max-sm:flex-col">
                                                    <button>Restart hosting</button>
                                                    <button>Turn off hosting</button>
                                                    <button>PHPMyAdmin (MySQL)</button>
                                                    <button>Launch Web FTP</button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* MySQL Databases */}
                                        <div class={`container ${tab == "mysql" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">MySQL databases</p>
                                            <button>Launch PHPMyAdmin</button>
                                            <div class="flex gap-2 items-center mt-4 max-sm:flex-col">
                                                <button class="flex items-center gap-2 max-sm:w-full max-sm:justify-center"><Plus /> Add a new database</button>
                                                <button class="flex items-center gap-2 max-sm:w-full max-sm:justify-center"><Minus /> Remove a database</button>
                                            </div>

                                            <div class="console">
                                                <p>[1] 'myprettywebsite_db'</p>
                                                <p class="rows">Username: <i>myprettywebsite</i></p>
                                                <p class="rows">Password: <i>sent to your email</i><button>Reset</button></p>
                                                <div class="mt-5">
                                                    <p class="rows">Host: <i>mysql.myprettywebsite.com</i></p>
                                                    <p class="rows">Port: <i>3306</i></p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* FTP */}
                                        <div class={`container ${tab == "webftp" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">Web FTP</p>
                                            <button>Launch Web FTP</button>
                                            <div class="flex gap-2 items-center mt-4 max-sm:flex-col">
                                                <button class="flex items-center gap-2 max-sm:w-full max-sm:justify-center"><Plus /> Add a new FTP user</button>
                                                <button class="flex items-center gap-2 max-sm:w-full max-sm:justify-center"><Minus /> Remove FTP user</button>
                                            </div>

                                            <div class="console">
                                                <p>[1] 'Default User'</p>
                                                <p class="rows">Username: <i>myprettywebsite_root</i></p>
                                                <p class="rows">Password: <i>sent to your email</i><button>Reset</button></p>
                                                <div class="mt-5">
                                                    <p class="rows">Host: <i>ftp.myprettywebsite.com</i></p>
                                                    <p class="rows">Port: <i>21</i></p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Tunnel Settings */}
                                        <div class={`container ${tab == "tunnel_settings" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">Cloudflare Tunnel Settings</p>
                                            <div class="flex justify-between items-center">
                                                <span>Tunnel ID:</span>
                                                <span class="opacity-80">e2c44*******30fd</span>
                                            </div>
                                            <div class="flex justify-between items-center">
                                                <span>Tunnel Status:</span>
                                                <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                            </div>
                                            <button class="mt-5">Configure Cloudflare Tunnel (redirect)</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>)}
                </>) : (<>
                    <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                        <p>Could not find web-hosting with the provided UUID.</p>
                        <p>Try again later.</p>
                    </div>
                </>)}
            </div>


            {/* <div>
                    <p>You have no assigned machines to you at the moment.</p>
                    <p class="text-center">Try again later.</p>
                </div> */}
        </div>
    </>)
}

export default WebhostOverview