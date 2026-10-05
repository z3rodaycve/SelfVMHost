import { useState } from 'react';

import TopBar from "../components/TopBar.jsx";

import { ChevronLeft } from 'lucide-react';
import { Cog } from 'lucide-react';
import { ChevronDown } from "lucide-react";

function MachineOverview() {
    // vm options tabs
    const [tab_opened, setTabOpen] = useState();
    const [tab, setTab] = useState("overview");

    return (<>
        <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
            <TopBar selected="services" />

            <div class="flex flex-col justify-center gap-15 mt-15">
                <div class="flex items-center gap-3 ml-5 mt-10">
                    <button><ChevronLeft width="32" /></button>
                    <span class="opacity-50">Go back</span>
                </div>
                {/* Virtual machines */}
                <div class="mx-5">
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
                                <p class="font-bold mb-2">Machine</p>
                                <div class="flex gap-2 max-sm:flex-col max-sm:text-center">
                                    <span class="tag">1 vCPU</span>
                                    <span class="tag">2 GB RAM</span>
                                    <span class="tag">15 GB STORAGE</span>
                                </div>
                                <div class="flex justify-between items-center mt-4">
                                    <span>Status:</span>
                                    <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                </div>

                                <div class="flex gap-1 flex-col w-fit mb-5">
                                    <p>Actions: </p>
                                    <div class="flex gap-2">
                                        <button>Restart VM</button>
                                        <button>Turn off VM</button>
                                    </div>
                                </div>

                                <div>
                                    <div class="w-full h-px bg-[#764922] mb-2 rounded-full"></div>
                                    <p>Console:</p>
                                    <div class="console">
                                        <span>#VM# help</span>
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
                                        <div class="flex justify-center gap-10 mr-5">
                                            <span>Domain</span>
                                            <span>Port</span>
                                        </div>

                                        <div class="flex flex-col items-center gap-2">
                                            <div class="flex gap-2">
                                                <input class="noshadow" type="text" defaultValue="vm-103.selfvmhost.com" />
                                                <input class="noshadow" type="text" defaultValue="127.0.0.1:80" />
                                            </div>

                                            <div class="flex gap-2 noshadow">
                                                <input class="noshadow" type="text" defaultValue="vm-103-ssl.selfvmhost.com" />
                                                <input class="noshadow" type="text" defaultValue="127.0.0.1:443" />
                                            </div>
                                        </div>

                                        <div class="mt-10">
                                            <p class="p-2 opacity-40 max-w-100">To use Port Forwarding you have to set Cloudflare API token in your account settings (Cloudflare free tier allows up to 1000/routes).</p>
                                            <button class="w-full">Save Changes</button>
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
            </div>


            {/* <div>
                    <p>You have no assigned machines to you at the moment.</p>
                    <p class="text-center">Try again later.</p>
                </div> */}
        </div>
    </>)
}

export default MachineOverview