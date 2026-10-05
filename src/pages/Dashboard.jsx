import TopBar from "../components/TopBar.jsx";

import { ChevronRight } from 'lucide-react';

function DashboardPage() {
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="services"/>

                <div className="flex flex-col md:items-center mx-auto px-5">
                    <div class="mt-10">
                        <h1 class="font-bold">Welcome to your dashboard, user!</h1>
                    </div>

                    <div class="flex flex-col justify-center gap-15 mt-15">
                        {/* Virtual machines */}
                        <div>
                            <h2 class="mb-5">Virtual Machines:</h2>
                            <div class="flex flex-col gap-5">
                                <div class="card w-fit max-sm:w-full">
                                    <p class="font-bold mb-2">My Awesome Machine</p>
                                    <div class="flex max-sm:flex-col max-sm:text-center gap-2">
                                        <span class="tag">1 vCPU</span>
                                        <span class="tag">2 GB RAM</span>
                                        <span class="tag">15 GB STORAGE</span>
                                    </div>
                                    <div class="flex justify-between items-center mt-4">
                                        <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                        <button><ChevronRight width="32" /></button>
                                    </div>
                                </div>

                                <div class="card w-fit max-sm:w-full">
                                    <p class="font-bold mb-2">My Awesome Machine</p>
                                    <div class="flex gap-2 max-sm:flex-col max-sm:text-center">
                                        <span class="tag">1 vCPU</span>
                                        <span class="tag">2 GB RAM</span>
                                        <span class="tag">15 GB STORAGE</span>
                                    </div>
                                    <div class="flex justify-between items-center mt-4">
                                        <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                        <button><ChevronRight width="32" /></button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Website hosting */}
                        <div>
                            <h2 class="mb-5">Website Hosting:</h2>
                            <div class="flex flex-col gap-5">
                                <div class="card w-fit max-sm:w-full">
                                    <p class="font-bold mb-2">My Website Hosting #1</p>
                                    <div class="flex gap-2 max-sm:flex-col max-sm:text-center">
                                        <span class="tag">1 vCPU</span>
                                        <span class="tag">2 GB RAM</span>
                                        <span class="tag">15 GB STORAGE</span>
                                    </div>
                                    <div class="flex justify-between items-center mt-4">
                                        <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                        <button><ChevronRight width="32" /></button>
                                    </div>
                                </div>

                                <div class="card w-fit max-sm:w-full">
                                    <p class="font-bold mb-2">My Website Hosting #2</p>
                                    <div class="flex gap-2 max-sm:flex-col max-sm:text-center">
                                        <span class="tag">1 vCPU</span>
                                        <span class="tag">2 GB RAM</span>
                                        <span class="tag">15 GB STORAGE</span>
                                    </div>
                                    <div class="flex justify-between items-center mt-4">
                                        <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                        <button><ChevronRight width="32" /></button>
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
            </div>
        </>
    )
}

export default DashboardPage