import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import Modal from "../components/Modal.jsx";
import UseCheckSession from '../components/CheckSession.jsx';
import ServiceStatus from '../components/ServiceStatus.jsx';

import { ChevronLeft } from 'lucide-react';
import { Cog } from 'lucide-react';
import { ChevronDown } from "lucide-react";

function WebhostOverview() {
    const navigate = useNavigate();

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");
    const [modal_type, setModalType] = useState(null);
    const [modal_id, setModalId] = useState(null);

    // webhost options tabs
    const [tab_opened, setTabOpen] = useState();
    const [tab, setTab] = useState("overview");

    const { uuid } = useParams(); // uuid parameter from url
    const username = UseCheckSession(); // check for session
    const [webhost_data, setWebhostData] = useState([]);
    const [service_status, setServiceStatus] = useState([]);

    const [dns_target, setDnsTargetValue] = useState({ dns_target: null });
    const [dns_name, setDnsName] = useState({ dns_name: null })

    const [port_forward, setPortForward] = useState(null);
    const [show_setup, setShowSetup] = useState(true);

    //                  Helper Functions
    async function setStatus(message) {
        showStatus(true);
        setStatusMessage(message);
        await sleep(3000);
        showStatus(false);
    }

    function openModal(modal_type, id) {
        setModalType(modal_type);
        setModalId(id);
    }

    //                  Web-hosting Functions
    async function getWebhostOverview(uuid) {
        const services_response = await fetch("http://localhost/selfvmhost/backend/services/get_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, service_type: 'web_hosting' }), credentials: "include" });
        const services_result = await services_response.json();
        if (services_result.status === "ok") {
            setWebhostData(services_result.data[0]);
            setServiceStatus(services_result.service_status);
            setPortForward(services_result.data[0].forwarding);
        } else {
            setServiceStatus("error");
        }
    }

    async function enableService(uuid) {
        const service_response = await fetch("http://localhost/selfvmhost/backend/services/enable_service.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, action: "add", service_type: "web_hosting" }), credentials: "include" })
        const service_result = await service_response.json();
        if (service_result.status == "ok") {
            const ftp_url = service_result.access;
            const mysql_url = service_result.mysql;

            const portforward_data = [
                {
                    "ftp_url": ftp_url,
                    "mysql_url": mysql_url

                }
            ];
            setPortForward(portforward_data);
            setStatus(service_result.message);
        } else {
            setStatus(service_result.message);
        }
    }

    async function checkSetup(uuid) {
        const action_request = await fetch("http://localhost/selfvmhost/backend/services/setup_webhosting.php", { method: "POST", body: new URLSearchParams({ uuid: uuid, type: "check" }), credentials: "include" });
        const action_response = await action_request.json();

        if (action_response.status == "ok") {
            if (action_response.state != "notfinished") {
                setShowSetup(false);
            } else {
                setDnsTargetValue({ dns_target: action_response.dns_target ?? null });
                setDnsName({ dns_name: action_response.dns_name ?? null });
            }
        }
    }

    useEffect(() => {
        if (uuid.length === 36) {
            getWebhostOverview(uuid);
            checkSetup(uuid);
        }
    }, [uuid]);

    return (<>
        <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
            <TopBar selected="services" username={username} />

            <div class="flex flex-col justify-center gap-15 mt-15">
                <div class="flex items-center gap-3 ml-5 mt-10" onClick={() => navigate('/dashboard')}>
                    <button><ChevronLeft width="32" /></button>
                    <span class="opacity-50">Go back</span>
                </div>

                {/* Modal */}
                {modal_type ? (<><Modal modal_type={modal_type} data={{ data: webhost_data, dns_target: dns_target, dns_name: dns_name }} id={modal_id} onClose={() => { setModalType(null); setModalId(null); }} /></>) : ''}

                {uuid.length === 36 ? (<>
                    {service_status.length == 0 ?
                        (<>
                            <div class="mx-5 pt-5 px-5 pb-2 bg-(--main-bg) border border-(--main-border) rounded-lg">
                                <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                                    <div class="loader"></div>
                                    <p>Loading your web-hosting.</p>
                                </div>
                                <small class="flex justify-end text-current/40">UUID: {uuid}</small>
                            </div>
                        </>) : service_status == "error" ? (<>
                            <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                <p>Could not find web-hosting with the provided UUID.</p>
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
                                        <a class="flex items-center gap-2 underline underline-offset-2 cursor-pointer" onClick={() => setTabOpen(!tab_opened)}><Cog width="16" />Website Options<ChevronDown width="16" /></a>
                                        <div class={`justify-center ${tab_opened ? "flex" : "hidden"}`}>
                                            <div class="flex justify-around w-full rounded-2xl bg-[#432818] border border-[#BB9457] mt-5 p-1.5 max-sm:flex-col max-sm:rounded-4xl">
                                                <a class={`nav_btn ${tab == "overview" ? "selected" : ""}`} onClick={() => setTab("overview")}>Overview</a>
                                                <a class={`nav_btn ${tab == "mysql" ? "selected" : ""}`} onClick={() => setTab("mysql")}>MySQL databases</a>
                                                <a class={`nav_btn ${tab == "webftp" ? "selected" : ""}`} onClick={() => setTab("webftp")}>FTP</a>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                                        {/* Overview */}
                                        <div class={`container ${tab == "overview" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">Web Hosting for <a class="link" href={webhost_data.domain_name}>{webhost_data.domain_name}</a></p>
                                            <div class="flex gap-2 text-center max-sm:flex-col">
                                                <span class="tag">{Math.floor(webhost_data.storage_space / 1000)} GB STORAGE</span>
                                                <span class="tag">{Math.floor(webhost_data.installed_memory / 1000)} GB RAM</span>
                                            </div>
                                            <div class="flex flex-col mt-4">
                                                <div class={`${show_setup ? "block" : "hidden"} ${!webhost_data.local_hostname ? "hidden" : "block"} bg-(--darker-bg) p-3 rounded-lg mb-5`}>
                                                    <span class="flex items-center gap-2 opacity-80">Your domain may not be pointed at your website hosting. See <a class="link -ml-1 cursor-pointer" onClick={() => openModal("setup_webhost")}>guide.</a></span>
                                                </div>

                                                <div class="flex justify-between items-center">
                                                    <span>Status:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}</span>
                                                </div>
                                                <div class={`${(webhost_data.domain_registrar).length < 1 ? "hidden" : "flex"} justify-between gap-5 items-center`}>
                                                    <span>Domain registrar:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{webhost_data.domain_registrar}</span>
                                                </div>
                                                {!webhost_data.local_hostname && (<><button class="mt-2.5" onClick={() => enableService(uuid)}>Enable service</button></>)}
                                            </div>

                                            {/* VM Statistics */}
                                            <div class={`my-5 ${service_status.cpu_usage == 0 ? 'hidden' : 'flex flex-col'}`}>
                                                <div class="flex justify-between items-center">
                                                    <span>Total uptime:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.uptime > 3600 ? `${(Math.round(service_status.uptime / 3600))} hr` : service_status.uptime > 86400 ? `${(Math.round(service_status.uptime / 86400))} day/s` : `${Math.round(service_status.uptime / 60)} minute/s`}</span>
                                                </div>

                                                <div class="flex justify-between items-center">
                                                    <span>Network usage:</span>
                                                    <span class="flex items-center gap-2 opacity-80">{service_status.total_network > 10 ** 12 ? `${(Math.round(service_status.total_network / 10 ** 12))} TB` : service_status.total_network > 10 ** 9 ? `${(Math.round(service_status.total_network / 10 ** 9))} GB` : `${(Math.round(service_status.total_network / 10 ** 6))} MB`}</span>
                                                </div>
                                            </div>

                                            <div class="flex gap-1 flex-col mb-5 mt-2.5">
                                                <p>Actions: </p>
                                                <div class="flex gap-2 max-sm:flex-col">
                                                    <ServiceStatus service_status={service_status} machine_data={webhost_data} />
                                                </div>
                                            </div>
                                        </div>

                                        {/* MySQL Databases */}
                                        <div class={`container ${tab == "mysql" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">MySQL databases</p>
                                            <button onClick={() => window.open(webhost_data.phpmyadmin_endpoint)}>Launch PHPMyAdmin</button>

                                            <div class={`${(webhost_data.local_hostname).length < 1 ? "hidden" : "console"}`}>
                                                <p class="rows">Username: <i>root</i></p>
                                                <p class="rows">Password: <i>sent to your email</i></p>
                                                <div class="mt-5">
                                                    <p class="rows">Host: <i>{webhost_data.local_hostname}</i></p>
                                                    <p class="rows">Port: <i>3306</i></p>
                                                </div>
                                            </div>
                                            <p class={`${(webhost_data.local_hostname).length < 1 ? "flex" : "hidden"} mt-5 text-current/80`}>In order to use MySQL databases you have to enable web-hosting.</p>
                                        </div>

                                        {/* FTP */}
                                        <div class={`container ${tab == "webftp" ? "" : "hidden"}`}>
                                            <p class="font-bold mb-2">Web FTP</p>
                                            <button onClick={() => window.open(webhost_data.webftp_endpoint)}>Launch Web FTP</button>

                                            <div class={`${(webhost_data.local_hostname).length < 1 ? "hidden" : "console"}`}>
                                                <p class="rows">Username: <i>{webhost_data.ftp_user}</i></p>
                                                <p class="rows">Password: <i>sent to your email</i></p>
                                                <div class="mt-5">
                                                    <p class="rows">Host: <i>{webhost_data.local_hostname}</i></p>
                                                    <p class="rows">Port: <i>21</i></p>
                                                </div>
                                            </div>
                                            <p class={`${(webhost_data.local_hostname).length < 1 ? "flex" : "hidden"} mt-5 text-current/80`}>In order to use FTP you have to enable web-hosting.</p>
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
        </div>
    </>)
}

export default WebhostOverview