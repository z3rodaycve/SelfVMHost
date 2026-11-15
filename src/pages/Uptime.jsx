import { useState, useEffect } from 'react';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { ChevronUp } from "lucide-react";
import { ChevronDown } from "lucide-react";

function UptimePage() {
    const username = UseCheckSession(); // check for session

    const [cpu_usage, setCPUUsage] = useState('');
    const [ram_usage, setRAMUsage] = useState('');
    const [io_delay, setIODelay] = useState('');
    const [netin_performance, setNetworkInPerformance] = useState('');
    const [netout_performance, setNetworkOutPerformance] = useState('');

    async function parseStatistics() {
        const statistics_request = await fetch("http://localhost/selfvmhost/backend/uptime.php", { method: "POST", body: new URLSearchParams({ timeframe: "hour" }), credentials: "include" });
        const statistics_result = await statistics_request.json();

        setCPUUsage(statistics_result.uptime.cpu_usage);
        setRAMUsage(statistics_result.uptime.ram_usage);
        setIODelay(statistics_result.uptime.io_delay);
        setNetworkInPerformance(statistics_result.uptime.network_in);
        setNetworkOutPerformance(statistics_result.uptime.network_out);
    }

    useEffect(() => {
        parseStatistics();
    }, []);
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                        <div>
                            <h1 class="font-bold">Uptime</h1>
                        </div>

                        <div>
                            <div class="bg-[#3b2315]/10 border border-[#BB9457] rounded-lg">
                                <div class="flex flex-col p-2 min-w-[50vw] max-sm:min-w-[80vw]">
                                    <div class={`${cpu_usage.length > 1 ? "block" : "hidden"} p-2`}>
                                        <p>CPU usage</p>
                                        <div class="flex flex-col">
                                            <div class="bg-[#BB9457] w-full h-1 rounded-lg"><div class="bg-[#764922] h-1" style={{ width: cpu_usage }}></div></div>
                                            <small class="self-end text-[#FFE6A7]/70">{cpu_usage}</small>
                                        </div>
                                    </div>
                                    <div class={`${ram_usage.length > 1 ? "block" : "hidden"} p-2`}>
                                        <p>RAM usage</p>
                                        <div class="flex flex-col">
                                            <div class="bg-[#BB9457] w-full h-1 rounded-lg"><div class="bg-[#764922] h-1" style={{ width: ram_usage }}></div></div>
                                            <small class="self-end text-[#FFE6A7]/70">{ram_usage}</small>
                                        </div>
                                    </div>
                                    <div class={`${io_delay.length > 1 ? "block" : "hidden"} p-2`}>
                                        <p>IO delay</p>
                                        <div class="flex flex-col items-end">
                                            <div class="bg-[#BB9457] w-full h-1 rounded-lg"><div class="bg-[#764922] h-1" style={{ width: io_delay }}></div></div>
                                            <small class="self-end text-[#FFE6A7]/70">{io_delay}</small>
                                        </div>
                                    </div>
                                    <div class={`${netout_performance.length > 1 && netin_performance.length > 1 ? "block" : "hidden"} p-2`}>
                                        <p>Live network traffic</p>
                                        <div class="flex flex-col sm:items-end max-sm:items-center">
                                            <div class="flex gap-5">
                                                <span class="flex items-center font-bold text-xl"><ChevronUp />{netout_performance}</span>
                                                <span class="flex items-center font-bold text-xl"><ChevronDown />{netin_performance}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <p class={`${cpu_usage.length < 1 && ram_usage.length < 1 && io_delay.length < 1 && netout_performance.length < 1 && netin_performance.length < 1 ? "block" : "hidden"} text-center text-current/80`}>No uptime statistics available.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default UptimePage