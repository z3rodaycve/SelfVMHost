import { X } from 'lucide-react';

function Modal() {
    return (
        <>
            {/* Action Modal */}
            {/* <div class="modal z-10">
            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                    <div class="flex justify-start">
                        <h2>Action</h2>
                    </div>
                    <button class="circle"><X width="18" /></button>
                </div>
                <div class="h-2"></div>
                <div class="bg-(--main-bg) rounded-xl p-4">
                    <div class="flex flex-col gap-1">
                        <p>Are you sure that you want to....?</p>
                        <div class="flex justify-center gap-2 my-2">
                            <button class="w-full">Yes</button>
                            <button class="w-full">No</button>
                        </div>
                    </div>
                </div>
            </div>
        </div> */}

            {/* User Modal */}
            {/* <div class="modal z-10">
            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                    <div class="flex justify-start">
                        <h2>Details about user <b class="underline">admin</b></h2>
                    </div>
                    <button class="circle"><X width="18" /></button>
                </div>
                <div class="h-2"></div>
                <div class="bg-(--main-bg) rounded-xl p-4">
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between">
                            <p>Username:</p>
                            <span class="bg-(--darker-bg) px-2 rounded-xl">admin</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <p>Date of registration:</p>
                            <span class="bg-(--darker-bg) px-2 rounded-xl">1/10/2026</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <p>Last login date:</p>
                            <span class="bg-(--darker-bg) px-2 rounded-xl">5/10/2026</span>
                        </div>
                        <div class="flex flex-col items-start">
                            <p>Services:</p>
                            <div className="flex self-center w-full overflow-x-auto rounded-lg mt-2 border border-(--main-border)">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Identifier</th>
                                            <th>Product</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td>Virtual Machine</td>
                                            <td>2vCPU, 2GB RAM, 30GB storage</td>
                                        </tr>
                                        <tr>
                                            <td>f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td>Web Hosting</td>
                                            <td>1vCPU, 1GB RAM, 15GB storage</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div class="flex flex-col gap-2 my-2">
                            <button>Permissions</button>
                            <button>Reset user password</button>
                            <button>Ban User</button>
                        </div>
                    </div>
                </div>
            </div>
        </div> */}

            {/* Virtual Machine Modal */}
            {/* <div class="modal z-10">
            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                    <div class="flex justify-start">
                        <h2>Info: Virtual Machine - <b class="underline">f47ac10b-58cc-4372-a567-0e02b2c3d479</b></h2>
                    </div>
                    <button class="circle"><X width="18" /></button>
                </div>
                <div class="h-2"></div>
                <div class="overflow-y-auto max-h-125">
                    <div class="bg-(--main-bg) rounded-xl p-4">
                        <div class="flex flex-col gap-1 max-sm:gap-2">
                            <div class="flex items-center justify-between max-sm:flex-col">
                                <p>Friendly Name:</p>
                                <span class="bg-(--darker-bg) px-2 rounded-xl">MyFirstVM</span>
                            </div>
                            <div class="flex items-center justify-between max-sm:flex-col">
                                <p>Proxmox VMID:</p>
                                <span class="bg-(--darker-bg) px-2 rounded-xl">312</span>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">VM Configuration:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Procesor (CPU):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1vCPU</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Installed memory (RAM):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">2048 MB</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Installed storage:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">16 GB (SSD)</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Network uplink:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">100 Mbit</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Additional Info:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Storage used:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">65% (5.6GB left)</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Network used (30 days):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1.65GB</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Port Forwarding:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">Yes</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Owner Information:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Machine Owner:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">@admin</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Date of registration:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1/10/2026</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col gap-2 mb-5">
                                <button>Power off VM</button>
                                <button>Force power off VM</button>
                                <button>Restart VM</button>
                                <button>Delete VM</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div> */}

            {/* Web Hosting Modal */}
            {/* <div class="modal z-10">
            <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                    <div class="flex justify-start">
                        <h2>Info: Web Hosting - <b class="underline">f47ac10b-58cc-4372-a567-0e02b2c3d479</b></h2>
                    </div>
                    <button class="circle"><X width="18" /></button>
                </div>
                <div class="h-2"></div>
                <div class="overflow-y-auto max-h-125">
                    <div class="bg-(--main-bg) rounded-xl p-4">
                        <div class="flex flex-col gap-1 max-sm:gap-2">
                            <div class="flex items-center justify-between max-sm:flex-col">
                                <p>Friendly Name:</p>
                                <span class="bg-(--darker-bg) px-2 rounded-xl">MyFirstWebsite</span>
                            </div>
                            <div class="flex items-center justify-between max-sm:flex-col">
                                <p>(VM) Proxmox VMID:</p>
                                <span class="bg-(--darker-bg) px-2 rounded-xl">313</span>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Website Configuration:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Domain Name:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">myprettywebisteishere.com</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Domain Registrar:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">GoDaddy</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Procesor (CPU):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1vCPU</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Installed memory (RAM):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1024 MB</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Installed storage:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">8 GB (SSD)</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Network uplink:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">100 Mbit</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Additional Info:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>MySQL databases:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">6 (385MB)</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Network used (30 days):</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">19.65GB</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Cloudflare Tunnel Status:</p>
                                    <span class="flex items-center gap-2 opacity-80"><div class="status_ico green"></div>Up</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                <h2 class="font-semibold">Owner Information:</h2>
                                <div class="my-2 w-full h-0.5 bg-white/10"></div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Machine Owner:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">@admin</span>
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Date of registration:</p>
                                    <span class="bg-(--darker-bg) px-2 rounded-xl">1/10/2026</span>
                                </div>
                                <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                            </div>

                            <div class="flex flex-col gap-2 mb-5">
                                <button>Power off hosting</button>
                                <button>Force power off hosting</button>
                                <button>Restart hosting</button>
                                <button>Change domain</button>
                                <button>Delete hosting</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div> */}

            {/* Create User Modal */}
            {/* <div class="modal z-10">
                <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                    <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                        <div class="flex justify-start">
                            <h2>Create a new user</h2>
                        </div>
                        <button class="circle"><X width="18" /></button>
                    </div>
                    <div class="h-2"></div>
                    <div class="overflow-y-auto max-h-125">
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Username:</p>
                                    <input type="text" name="username" placeholder="admin" />
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>E-mail:</p>
                                    <input type="email" placeholder="admin@example.com" />
                                </div>
                                <small>A temporary password will be sent to the user's email.</small>

                                <div class="flex flex-col gap-2 my-5">
                                    <button>Permissions</button>
                                    <button>Create User</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div> */}

            {/* Create Virtual Machines Modal */}
            {/* <div class="modal z-10">
                <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                    <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                        <div class="flex justify-start">
                            <h2>Create a virtual machine</h2>
                        </div>
                        <button class="circle"><X width="18" /></button>
                    </div>
                    <div class="h-2"></div>
                    <div class="overflow-y-auto overflow-x-hidden max-h-125">
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Friendly Name:</p>
                                    <input type="text" name="friendlyname" placeholder="MyVirtualMachine" />
                                </div>

                                <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                    <h2 class="font-semibold">VM Configuration:</h2>
                                    <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Procesor (CPU):</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="vcpu" class="w-8 text-center" placeholder="1" />
                                                <small>vCPU</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 13vCPU</small>
                                    </div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Installed memory (RAM):</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="ram" class="w-18 text-center" placeholder="1024" />
                                                <small>MB</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 32GB RAM (32768 MB)</small>
                                    </div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Storage:</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="storage" class="w-18 text-center" placeholder="16" />
                                                <small>GB</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 16.5TB HDD, 600GB SSD</small>
                                    </div>

                                    <div class="flex flex-col items-center gap-3 justify-between">
                                        <div class="flex flex-col gap-2 self-start">
                                            <p>Network uplink:</p>
                                            <input type="text" placeholder="Interface" class="w-24 text-center" />
                                            <div className="flex overflow-x-auto rounded-lg border border-(--main-border) max-sm:max-w-60">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Interface</th>
                                                            <th>Friendly Name</th>
                                                            <th>Link speed</th>
                                                            <th>Used</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr>
                                                            <td>eth01</td>
                                                            <td>ArubaSW-23</td>
                                                            <td>100Mbit</td>
                                                            <td>3x</td>
                                                        </tr>
                                                        <tr>
                                                            <td>eth01</td>
                                                            <td>ArubaSW-22</td>
                                                            <td>1Gbit</td>
                                                            <td>10x</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="my-4">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>OS:</p>
                                            <div class="flex items-center gap-3">
                                                <input type="checkbox" id="ostype" name="debian13" value="debian13" />
                                                <label htmlFor="debian13">Debian 13</label>

                                                <input class="checkbox" type="checkbox" id="ostype" name="fedora44" value="fedora44" />
                                                <label htmlFor="debian13">Fedora Workstation 44</label>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                </div>

                                <div class="mb-2">
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>Assign to:</p>
                                        <div class="flex items-center gap-2 ">
                                            <input type="text" name="username" class="w-48 text-center" placeholder="username" />
                                        </div>
                                    </div>
                                </div>
                                
                                <div class="flex flex-col gap-2 my-5">
                                    <button>Create virtual machine</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div> */}

            {/* Create Web Hosting Modal */}
            {/* <div class="modal z-10">
                <div class="p-2 w-[80vw] 2xl:w-[30vw] max-w-400 bg-(--darker-bg) border border-(--main-border) rounded-xl">
                    <div class="flex justify-between px-2 p-2 items-center bg-(--main-bg) rounded-xl">
                        <div class="flex justify-start">
                            <h2>Create new website hosting</h2>
                        </div>
                        <button class="circle"><X width="18" /></button>
                    </div>
                    <div class="h-2"></div>
                    <div class="overflow-y-auto overflow-x-hidden max-h-125">
                        <div class="bg-(--main-bg) rounded-xl p-4">
                            <div class="flex flex-col gap-2 max-sm:gap-3">
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <p>Domain:</p>
                                    <input type="text" name="domain" placeholder="mywebsite.com" />
                                </div>
                                <div class="flex items-center justify-between max-sm:flex-col">
                                    <span>Registrar:</span>
                                    <span>GoDaddy</span>
                                </div>

                                <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                    <h2 class="font-semibold">Website Configuration:</h2>
                                    <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Procesor (CPU):</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="vcpu" class="w-8 text-center" placeholder="1" />
                                                <small>vCPU</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 13vCPU</small>
                                    </div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Installed memory (RAM):</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="ram" class="w-18 text-center" placeholder="1024" />
                                                <small>MB</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 32GB RAM (32768 MB)</small>
                                    </div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Web Storage:</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="storage" class="w-18 text-center" placeholder="16" />
                                                <small>GB</small>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">Available 16.5TB HDD, 600GB SSD</small>
                                    </div>

                                    <div class="flex flex-col items-center gap-3 justify-between">
                                        <div class="flex flex-col gap-2 self-start">
                                            <p>Network uplink:</p>
                                            <input type="text" placeholder="Interface" class="w-24 text-center" />
                                            <div className="flex overflow-x-auto rounded-lg border border-(--main-border) max-sm:max-w-60">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>Interface</th>
                                                            <th>Friendly Name</th>
                                                            <th>Link speed</th>
                                                            <th>Used</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr>
                                                            <td>eth01</td>
                                                            <td>ArubaSW-23</td>
                                                            <td>100Mbit</td>
                                                            <td>3x</td>
                                                        </tr>
                                                        <tr>
                                                            <td>eth01</td>
                                                            <td>ArubaSW-22</td>
                                                            <td>1Gbit</td>
                                                            <td>10x</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                </div>

                                <div class="flex flex-col my-2 gap-1 max-sm:gap-2">
                                    <h2 class="font-semibold">Services Configuration:</h2>
                                    <div class="my-2 w-full h-0.5 bg-white/10"></div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>Allow MySQL database:</p>
                                            <div class="flex items-center gap-3">
                                                <input type="checkbox" id="usemysql" name="allowmysql" value="allowmysql" />
                                                <label htmlFor="allowmysql">Yes</label>

                                                <input type="checkbox" id="usemysql" name="allowmysql" value="allowmysql" />
                                                <label htmlFor="allowmysql">No</label>
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">A default database will be automatically created.</small>
                                    </div>

                                    <div class="mb-2">
                                        <div class="flex items-center justify-between max-sm:flex-col">
                                            <p>MySQL databases limit:</p>
                                            <div class="flex items-center gap-2 ">
                                                <input type="text" name="limitmysql" class="w-16 text-center" placeholder="3" />
                                            </div>
                                        </div>
                                        <small class="flex justify-end max-sm:justify-center mt-2">'None' for unlimited databases.</small>
                                    </div>
                                    <div class="mt-2 w-full h-0.5 bg-white/10"></div>
                                </div>

                                <div class="mb-2">
                                    <div class="flex items-center justify-between max-sm:flex-col">
                                        <p>Assign to:</p>
                                        <div class="flex items-center gap-2 ">
                                            <input type="text" name="username" class="w-48 text-center" placeholder="username" />
                                        </div>
                                    </div>
                                </div>
                                <div class="flex flex-col gap-2 my-5">
                                    <button>Create website hosting</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div> */}
        </>
    );
}

export default Modal