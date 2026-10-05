import { useState } from "react";

import TopBar from "../components/TopBar.jsx";
import Modal from "../components/Modal.jsx";

import { Settings } from 'lucide-react';
import { Search } from 'lucide-react';
import { Plus } from 'lucide-react';

import '../index.css';

function AdminDashboard() {
    const [search_bar, showSearchBar] = useState();

    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="admin_overview" />

                <div class="flex flex-col px-5">
                    <div class="mt-10">
                        <h1 class="font-bold mx-5">Welcome to admin dashboard!</h1>
                    </div>

                    <div class="flex flex-col justify-center gap-15 mt-15">
                        {/* Users */}
                        <div>
                            <div class="flex items-center gap-2">
                                <h2>Users</h2>
                                <button><Plus width="16" /></button>
                                <button onClick={() => showSearchBar("users")}><Search width="16" /></button>
                                <input type="text" placeholder="Search" class={`${search_bar == "users" ? "block" : "hidden"}`} />
                            </div>
                            <div className="overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>No.</th>
                                            <th>Username</th>
                                            <th>Date Registered</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>1</td>
                                            <td>admin</td>
                                            <td>30/09/2026 14:41:23</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                        <tr>
                                            <td>2</td>
                                            <td>admin</td>
                                            <td>30/09/2026 14:41:23</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Machines */}
                        <div>
                            <div class="flex items-center gap-2">
                                <h2>Virtual Machines</h2>
                                <button><Plus width="16" /></button>
                                <button onClick={() => showSearchBar("vms")}><Search width="16" /></button>
                                <input type="text" placeholder="Search" class={`${search_bar == "vms" ? "block" : "hidden"}`} />
                            </div>
                            <div className="overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>No.</th>
                                            <th>Machine Specs</th>
                                            <th>Machine Owner</th>
                                            <th class="max-sm:hidden">Unique Identifier</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>1</td>
                                            <td>2vCPU, 8GB ram, 30GB storage</td>
                                            <td>@admin</td>
                                            <td class="max-sm:hidden">f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                        <tr>
                                            <td>2</td>
                                            <td>1vCPU, 2GB ram, 15GB storage</td>
                                            <td>@user3001</td>
                                            <td class="max-sm:hidden">f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Web Hosting */}
                        <div>
                            <div class="flex items-center gap-2">
                                <h2>Web Hosting</h2>
                                <button><Plus width="16" /></button>
                                <button onClick={() => showSearchBar("webhost")}><Search width="16" /></button>
                                <input type="text" placeholder="Search" class={`${search_bar == "webhost" ? "block" : "hidden"}`} />
                            </div>
                            <div className="overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>No.</th>
                                            <th>Website</th>
                                            <th>Website Configuration</th>
                                            <th>Hosting Owner</th>
                                            <th class="max-sm:hidden">Unique Identifier</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>1</td>
                                            <td>veryl****ebsite.com</td>
                                            <td>2vCPU, 2GB ram, 30GB storage</td>
                                            <th>@admin</th>
                                            <td class="max-sm:hidden">f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                        <tr>
                                            <td>2</td>
                                            <td>veryl****ebsite.com</td>
                                            <td>1vCPU, 2GB ram, 15GB storage</td>
                                            <th>@johndoe</th>
                                            <td class="max-sm:hidden">f47ac10b-58cc-4372-a567-0e02b2c3d479</td>
                                            <td><button><Settings width="20" /></button></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <Modal/>

                </div>
            </div>
        </>
    )
}

export default AdminDashboard