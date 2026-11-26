import { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import Modal from "../components/Modal.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { Settings } from 'lucide-react';
import { Search } from 'lucide-react';
import { Plus } from 'lucide-react';
import { Cog } from 'lucide-react';
import { ChevronDown } from 'lucide-react';
import { Server } from 'lucide-react';

import '../index.css';

function AdminDashboard() {
    const navigate = useNavigate();
    const username = UseCheckSession(); // check for session

    // option tabs
    const [option_opened, setOptionOpen] = useState();
    const [tab_opened, setTabOpen] = useState();

    // search
    const [search_bar, showSearchBar] = useState();
    const [users_query, setUsersQuery] = useState("");
    const [vms_query, setVmsQuery] = useState("");
    const [webhost_query, setWebhostQuery] = useState("");

    const [modal_type, setModalType] = useState(null);
    const [modal_id, setModalId] = useState(null);

    const [allow_page, setAllowPage] = useState(false);

    let user_index = 1;
    let vms_index = 1;
    let webhost_index = 1;
    const [parsed_details, setParsedDetails] = useState(null);

    async function checkIfAdmin() {
        const check_request = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: true }), credentials: 'include' });
        const check_result = await check_request.json();

        if (check_result.status == "error") {
            navigate('/dashboard');
        } else if (check_result.status == "ok") {
            setAllowPage(true);
        }
    }

    async function parseDetails() {
        const details_request = await fetch("http://localhost/selfvmhost/backend/admin/fetch_info.php", { credentials: 'include' });
        const details_result = await details_request.json();
        setParsedDetails(details_result);
    }

    function openModal(modal_type, id) {
        setModalType(modal_type);
        setModalId(id);
    }

    useEffect(() => {
        checkIfAdmin();
        parseDetails();
    }, []);
    return (
        <>
            {!allow_page ? '' : (
                <>
                    <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                        <TopBar selected="admin_overview" username={username} />

                        <div class="flex flex-col px-5">
                            <div class="mt-10">
                                <h1 class="font-bold">Welcome to admin dashboard!</h1>
                            </div>

                            <div class="mt-10">
                                <h2>Configuration Options</h2>
                                <div class="flex flex-col mt-5 gap-5">
                                    {/* Hosting */}
                                    <div>
                                        <a class="flex items-center gap-2 underline underline-offset-2 cursor-pointer" onClick={() => option_opened == "hosting" ? setOptionOpen("") : setOptionOpen("hosting")}><Server width="16" />Hosting<ChevronDown width="16" /></a>
                                        <div class={`${option_opened == "hosting" ? 'flex' : 'hidden'} justify-center`}>
                                            <div class="flex justify-around w-full rounded-2xl bg-[#432818] border border-[#BB9457] mt-5 p-1.5 max-sm:flex-col max-sm:rounded-4xl">
                                                <a class="nav_btn" onClick={() => setModalType("storage")}>Storage</a>
                                                <a class="nav_btn" onClick={() => setModalType("networking")}>Networking</a>
                                                <a class="nav_btn" onClick={() => setModalType("service_templates")}>Service Templates</a>
                                                <a class="nav_btn" onClick={() => setModalType("logs")}>Logs</a>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Personalization */}
                                    <div>
                                        <a class="flex items-center gap-2 underline underline-offset-2 cursor-pointer" onClick={() => option_opened == "personalization" ? setOptionOpen("") : setOptionOpen("personalization")}><Cog width="16" />Personalization<ChevronDown width="16" /></a>
                                        <div class={`${option_opened == "personalization" ? 'flex' : 'hidden'} justify-center`}>
                                            <div class="flex justify-around w-full rounded-2xl bg-[#432818] border border-[#BB9457] mt-5 p-1.5 max-sm:flex-col max-sm:rounded-4xl">
                                                <a class="nav_btn" onClick={() => setModalType("branding")}>Branding/API</a>
                                                <a class="nav_btn" onClick={() => setModalType("email_config")}>Email Configuration</a>
                                                <a class="nav_btn" onClick={() => setModalType("support_tickets")}>Support Tickets</a>
                                                <a class="nav_btn" onClick={() => setModalType("uptime_config")}>Statistics/Uptime</a>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Modal */}
                            {modal_type ? (<><Modal modal_type={modal_type} data={parsed_details} id={modal_id} onClose={() => { setModalType(null); setModalId(null); }} /></>) : ''}

                            <div class="flex flex-col justify-center gap-15 mt-15">
                                {/* Users */}
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2>Users</h2>
                                        <button onClick={() => openModal('create_user')}><Plus width="16" /></button>
                                        <button onClick={() => showSearchBar("users")}><Search width="16" /></button>
                                        <input type="text" placeholder="Search" class={`${search_bar == "users" ? "block" : "hidden"}`} onChange={(e) => setUsersQuery(e.target.value)} value={users_query} />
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
                                                {(() => {
                                                    if (parsed_details) {
                                                        let user_rows = [];

                                                        Object.entries(parsed_details.data.users)
                                                            .filter(user_row =>
                                                                user_row[1].username
                                                                    .toLowerCase()
                                                                    .includes(users_query.toLowerCase().trim())
                                                            )
                                                            .forEach(user_row => {
                                                                user_rows.push(
                                                                    <tr key={user_index} className="max-sm:text-sm">
                                                                        <td>{user_index}</td>
                                                                        <td>{user_row[1].username} {user_row[1].username == username ? '(you)' : ''}</td>
                                                                        <td>{convert_time(user_row[1].registry_date)}</td>
                                                                        <td><button onClick={() => openModal('user_info', user_row[1].username)}><Settings width="20" /></button></td>
                                                                    </tr>
                                                                );

                                                                user_index++;
                                                            });

                                                        return user_rows;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Machines */}
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2>Virtual Machines</h2>
                                        <button onClick={() => openModal('create_vm')}><Plus width="16" /></button>
                                        <button onClick={() => showSearchBar("vms")}><Search width="16" /></button>
                                        <input type="text" placeholder="Search" class={`${search_bar == "vms" ? "block" : "hidden"}`} onChange={(e) => setVmsQuery(e.target.value)} value={vms_query} />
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
                                                {(() => {
                                                    if (parsed_details) {
                                                        let vm_rows = [];
                                                        
                                                        if ((parsed_details.data.vms).length < 1){
                                                            return (<><p class="text-center text-current/90">No virtual machines yet.</p></>);
                                                        }

                                                        Object.entries(parsed_details.data.vms)
                                                            .filter(vm_row =>
                                                                vm_row[1].vm_db.uuid
                                                                    .toLowerCase()
                                                                    .includes(vms_query.toLowerCase().trim())
                                                            )
                                                            .forEach(vm_row => {
                                                                vm_rows.push(
                                                                    <tr key={vms_index} className="max-sm:text-sm">
                                                                        <td>{vms_index}</td>
                                                                        <td>{vm_row[1].vm_data.vcpus}vCPU, {Math.round(vm_row[1].vm_data.installed_memory / 1024)}GB ram, {Math.floor(vm_row[1].vm_data.storage_space / 1000)}GB storage</td>
                                                                        <td>{vm_row[1].vm_db.owner}</td>
                                                                        <td>{vm_row[1].vm_db.uuid}</td>
                                                                        <td><button onClick={() => openModal('vm_info', vm_row[1].vm_db.proxmox_vmid)}><Settings width="20" /></button></td>
                                                                    </tr>
                                                                );

                                                                vms_index++;
                                                            });

                                                        return vm_rows;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Web Hosting */}
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2>Web Hosting</h2>
                                        <button onClick={() => openModal("create_webhost")}><Plus width="16" /></button>
                                        <button onClick={() => showSearchBar("webhost")}><Search width="16" /></button>
                                        <input type="text" placeholder="Search" class={`${search_bar == "webhost" ? "block" : "hidden"}`} onChange={(e) => setWebhostQuery(e.target.value)} value={webhost_query} />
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
                                                {(() => {
                                                    if (parsed_details) {
                                                        let webhost_rows = [];
                                                        
                                                        if ((parsed_details.data.webhost).length < 1){
                                                            return (<><p class="text-center text-current/90">No web-hosting yet.</p></>);
                                                        }

                                                        Object.entries(parsed_details.data.webhost)
                                                            .filter(webhost_row =>
                                                                webhost_row[1].webhost_db.uuid
                                                                    .toLowerCase()
                                                                    .includes(webhost_query.toLowerCase().trim())
                                                            )
                                                            .forEach(webhost_row => {
                                                                webhost_rows.push(
                                                                    <tr key={webhost_index} className="max-sm:text-sm">
                                                                        <td>{webhost_index}</td>
                                                                        <td>{(webhost_row[1].webhost_db.domain_name).length > 1 ? webhost_row[1].webhost_db.domain_name : "Not set"}</td>
                                                                        <td>{webhost_row[1].webhost_data.vcpus}vCPU, {Math.round(webhost_row[1].webhost_data.installed_memory / 1024)}GB ram, {Math.floor(webhost_row[1].webhost_data.storage_space / 1000)}GB storage</td>
                                                                        <td>{webhost_row[1].webhost_db.owner}</td>
                                                                        <td>{webhost_row[1].webhost_db.uuid}</td>
                                                                        <td><button onClick={() => openModal('webhost_info', webhost_row[1].webhost_db.proxmox_vmid)}><Settings width="20" /></button></td>
                                                                    </tr>
                                                                );

                                                                webhost_index++;
                                                            });

                                                        return webhost_rows;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>)}
        </>
    )
}

export default AdminDashboard