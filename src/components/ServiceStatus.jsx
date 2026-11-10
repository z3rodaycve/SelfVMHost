import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

import { Power } from 'lucide-react';
import { RotateCcw } from 'lucide-react';

function ServiceStatus({ service_status, machine_data }) {
    const navigate = useNavigate();
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const [is_loading, setLoading] = useState(false);

    async function showLoading() {
        setLoading(true);
        await sleep(2000);
        setLoading(false);
        navigate(0);
    }

    async function changeStatus(action_type) {
        const base_response = await fetch("http://localhost/selfvmhost/backend/services/status.php", { method: "POST", body: new URLSearchParams({ uuid: machine_data.uuid, service_type: machine_data.service_type, action_type: action_type }), credentials: 'include' });
        await showLoading();
    }

    return (
        <>
            <div class="flex flex-col gap-2">
                <small class={`${is_loading ? "block" : "hidden"}`}>Performing action...</small>
                <div class="flex flex-row gap-2">
                    {service_status.status === "running" ? (<><button class="subico" onClick={() => changeStatus("reboot")}><RotateCcw class="w-5" />Reboot {machine_data.service_type == "virtual_machines" ? "VM" : "hosting"}</button><button onClick={() => changeStatus("shutdown")}>Turn off {machine_data.service_type == "virtual_machines" ? "VM" : "hosting"}</button><button onClick={() => changeStatus("force_stop")}>Force stop {machine_data.service_type == "virtual_machines" ? "VM" : "hosting"}</button></>) : ''}
                    {service_status.status === "stopped" ? (<><button class="subico" onClick={() => changeStatus("start")}><Power class="w-5" />Power on {machine_data.service_type == "virtual_machines" ? "VM" : "hosting"}</button></>) : ''}
                </div>
            </div>
        </>
    )
}
export default ServiceStatus