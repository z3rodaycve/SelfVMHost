import { useState } from "react";

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { Lock } from 'lucide-react';

function SettingsPage() {
    const username = UseCheckSession(); // check for session
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const [new_username, setNewUsername] = useState("");
    const [new_email, setNewEmail] = useState("");
    const [current_password, setCurrentPassword] = useState("");
    const [new_password, setNewPassword] = useState("");
    const [cloudflare_api, setCloudflareAPI] = useState("");

    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");

    async function saveSettings() {
        if (new_username.length > 0 && current_password.length > 0) {
            // username change
        } else if (current_password.length > 0 && new_password.length > 0) {
            const change_pass = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ current_password: current_password, new_password: new_password }), credentials: "include" });
            const change_pass_res = await change_pass.json();

            showStatus(true);
            setStatusMessage(change_pass_res.message);
            await sleep(2000);
            showStatus(false);
        } else if (cloudflare_api.length > 0) {
            // change cloudflare api token
        }

        // clear all inputs
        setNewUsername("");
        setCurrentPassword("");
        setNewPassword("");
        setCloudflareAPI("");
    }
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="settings" username={username} />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    {/* User Settings */}
                    <div class="flex flex-col gap-10">
                        {/* Status Message */}
                        <div class={`${show_status ? "block" : "hidden"} bg-(--darker-bg) rounded-lg border border-(--main-border) p-4`}>
                            <p>{status_message}</p>
                        </div>

                        <h1 class="font-bold">User Settings</h1>
                        <div class="flex flex-col gap-5">
                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>Username: </p>
                                <input type="text" placeholder={username} onChange={(e) => setNewUsername(e.target.value)} />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>E-mail: </p>
                                <input type="text" placeholder="myemail@localhost" onChange={(e) => setNewEmail(e.target.value)} />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>Current Password: </p>
                                <input type="password" placeholder="********" onChange={(e) => setCurrentPassword(e.target.value)} />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>New Password: </p>
                                <input type="password" placeholder="********" onChange={(e) => setNewPassword(e.target.value)} />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>2FA: </p>
                                <div class="flex gap-2">
                                    <button>Enable 2FA</button>
                                    <button class="flex gap-2"><Lock width="16" />Disable 2FA</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Port Forwarding */}
                    <div class="flex flex-col gap-10">
                        <h1 class="font-bold">Port Forwarding</h1>
                        <div class="flex flex-col gap-5">
                            <h2>Cloudflare Tunnel</h2>
                            <div>
                                <div>
                                    <div class="flex items-center justify-between mb-2 max-sm:gap-10">
                                        <p>API Key: </p>
                                        <input type="text" placeholder="ey365a2......" onChange={(e) => setCloudflareAPI(e.target.value)} />
                                    </div>
                                    <small>You can get your API key at <a href="https://dash.cloudflare.com/profile/api-tokens" class="link">https://dash.cloudflare.com/profile/api-tokens</a></small>
                                </div>
                            </div>

                            <div class="mt-10">
                                <button class="w-full" onClick={saveSettings}>Save Changes</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default SettingsPage