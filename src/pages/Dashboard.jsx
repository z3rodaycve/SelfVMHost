import { ChevronRight } from 'lucide-react';

function DashboardPage() {
    return (
        <>
            <div class="pb-10">
                <div class="flex justify-center">
                    <div class="flex justify-around w-full mx-5 rounded-full p-4 bg-[#432818] border border-[#BB9457] mt-5 max-sm:flex-col max-sm:rounded-4xl">
                        <a class="nav_btn selected">My Machines</a>
                        <a class="nav_btn">Settings</a>
                        <a class="nav_btn">Log out</a>
                    </div>
                </div>

                <div class="mt-10">
                    <h1 class="font-bold mx-5">Welcome to your dashboard, user!</h1>
                </div>

                <div class="flex flex-col justify-center gap-15 mt-15">
                    {/* Virtual machines */}
                    <div>
                        <h2 class="ml-5 mb-5">Virtual Machines:</h2>
                        <div class="flex flex-col mx-5 gap-5">
                            <div class="container">
                                <p class="font-bold mb-2">My Awesome Machine</p>
                                <div class="flex gap-2">
                                    <span class="tag">1 vCPU</span>
                                    <span class="tag">2 GB RAM</span>
                                    <span class="tag">15 GB STORAGE</span>
                                </div>
                                <div class="flex justify-between items-center mt-4">
                                    <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                    <button><ChevronRight width="32" /></button>
                                </div>
                            </div>

                            <div class="container">
                                <p class="font-bold mb-2">My Awesome Machine</p>
                                <div class="flex gap-2">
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
                        <h2 class="ml-5 mb-5">Website Hosting:</h2>
                        <div class="flex flex-col mx-5 gap-5">
                            <div class="container">
                                <p class="font-bold mb-2">My Awesome Machine</p>
                                <div class="flex gap-2">
                                    <span class="tag">1 vCPU</span>
                                    <span class="tag">2 GB RAM</span>
                                    <span class="tag">15 GB STORAGE</span>
                                </div>
                                <div class="flex justify-between items-center mt-4">
                                    <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                    <button><ChevronRight width="32" /></button>
                                </div>
                            </div>

                            <div class="container">
                                <p class="font-bold mb-2">My Awesome Machine</p>
                                <div class="flex gap-2">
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
        </>
    )
}

export default DashboardPage