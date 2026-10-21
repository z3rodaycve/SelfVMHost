import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { ChevronRight } from 'lucide-react';

function DashboardPage() {
    const navigate = useNavigate();

    const [vm_services, setVMServices] = useState([]);
    const [web_services, setWebServices] = useState([]);
    const [service_statuses, setServiceStatuses] = useState([]);
    const username = UseCheckSession(); // check for session

    async function fetchServices() {
        const services_response = await fetch("http://localhost/selfvmhost/backend/services/services_overview.php", { credentials: "include" });
        const services_result = await services_response.json();
        if (services_result.status === "ok") {
            setVMServices(services_result.vm_data);
            setWebServices(services_result.webhost_data);
            let statuses_data = {};

            // parse status for virtual machines
            await Promise.all(services_result.vm_data.map((async (service) => {
                const status_response = await fetch("http://localhost/selfvmhost/backend/services/services_overview.php", { method: "POST", body: new URLSearchParams({ uuid: service.uuid, service_type: service.service_type }), credentials: "include" });
                const status_result = await status_response.json();
                if (status_result.status === "ok") {
                    statuses_data[service.uuid] = status_result.service_status;
                }
            })));

            // parse status for web hosting
            await Promise.all(services_result.webhost_data.map((async (service) => {
                const status_response = await fetch("http://localhost/selfvmhost/backend/services/services_overview.php", { method: "POST", body: new URLSearchParams({ uuid: service.uuid, service_type: service.service_type }), credentials: "include" });
                const status_result = await status_response.json();
                if (status_result.status === "ok") {
                    statuses_data[service.uuid] = status_result.service_status;
                }
            })));

            setServiceStatuses(statuses_data);
        }
    };

    useEffect(() => {
        fetchServices();
    }, []);
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="services" username={username} />

                <div className="flex flex-col md:items-center mx-auto px-5">
                    <div class="mt-10">
                        <h1 class="font-bold">Welcome to your dashboard, {`${username}`}!</h1>
                    </div>

                    <div class="flex flex-col justify-center gap-15 mt-15">
                        {/* Virtual machines */}
                        <div>
                            <h2 class="mb-5">Virtual Machines:</h2>
                            <div class="flex flex-col gap-5">
                                {vm_services.length > 0
                                    ? vm_services.map((vm) => {
                                        const service_status = service_statuses[vm.uuid] ? JSON.parse(service_statuses[vm.uuid]) : { "status": "unknown" };
                                        return (
                                            <>
                                                <div class="card w-fit min-w-full">
                                                    <p class="font-bold mb-2">{vm.friendly_name}</p>
                                                    <div class="flex max-sm:flex-col max-sm:text-center gap-2">
                                                        <span class="tag">{vm.vcpus} vCPU</span>
                                                        <span class="tag">{Math.floor(vm.installed_memory / 1000)} GB RAM</span>
                                                        <span class="tag">{Math.floor(vm.storage_space / 1000)} GB STORAGE</span>
                                                    </div>
                                                    <div class="flex justify-between items-center mt-4">
                                                        <span class="flex items-center gap-2 opacity-80">
                                                            {service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}
                                                        </span>
                                                        <button onClick={() => navigate(`/vm_overview/${vm.uuid}`)}><ChevronRight width="32" /></button>
                                                    </div>
                                                </div>
                                            </>
                                        )
                                    })

                                    : (<div>
                                        <p>You have no assigned virtual machines to you at the moment.</p>
                                        <p>Try again later.</p>
                                    </div>)
                                }
                            </div>
                        </div>

                        {/* Website hosting */}
                        <div>
                            <h2 class="mb-5">Website Hosting:</h2>
                            <div class="flex flex-col gap-5">
                                {web_services.length > 0
                                    ? web_services.map((web) => {
                                        const service_status = service_statuses[web.uuid] ? JSON.parse(service_statuses[web.uuid]) : { "status": "unknown" };
                                        return (
                                            <>
                                                <div class="card w-fit min-w-full">
                                                    <p class="font-bold mb-2">{web.friendly_name}</p>
                                                    <div class="flex max-sm:flex-col max-sm:text-center gap-2">
                                                        <span class="tag">{web.vcpus} vCPU</span>
                                                        <span class="tag">{Math.floor(web.installed_memory / 1000)}GB RAM</span>
                                                        <span class="tag">{Math.floor(web.storage_space / 1000)} GB STORAGE</span>
                                                    </div>
                                                    <small>Site: {web.domain_name}</small>
                                                    <div class="flex justify-between items-center mt-4">
                                                        <span class="flex items-center gap-2 opacity-80">
                                                            {service_status.status === "stopped" ? (<><div class="status_ico red"></div>Stopped</>) : service_status.status === "running" ? (<><div class="status_ico green"></div>Up</>) : service_status.status === "unknown" ? (<><div class="status_ico down"></div>Unknown</>) : ''}
                                                        </span>
                                                        <button onClick={() => navigate(`/webhost_overview/${web.uuid}`)}><ChevronRight width="32" /></button>
                                                    </div>
                                                </div>
                                            </>
                                        )
                                    })

                                    : (<div>
                                        <p>You have no assigned website hosting to you at the moment.</p>
                                        <p>Try again later.</p>
                                    </div>)
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default DashboardPage