import { useEffect, useState } from "react";
import QRCode from "react-qr-code";

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { Lock } from 'lucide-react';

function SettingsPage() {
    const username = UseCheckSession(); // check for session
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const [new_username, setNewUsername] = useState("");
    const [current_email, setCurrentEmail] = useState("");
    const [new_email, setNewEmail] = useState("");
    const [current_password, setCurrentPassword] = useState("");
    const [new_password, setNewPassword] = useState("");
    const [cloudflare_api, setCloudflareAPI] = useState("");
    const [ssh_pubkey, setSSHPubKey] = useState("");
    const [twofactor_secret, setTwoFactorSecret] = useState("");
    const [qr_code, setQRCodeValue] = useState("");
    const [has_twofactor, setHasTwoFactor] = useState(false);

    // Login history
    const [login_history, setLoginHistory] = useState('');

    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");

    async function saveSettings(twofa = null) {
        let status_msg = '';

        if (new_username.length > 0 && current_password.length > 0) {
            // username change
            const userchange_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ new_username: new_username }), credentials: "include" });
            const userchange_res = await userchange_req.json();
            status_msg = userchange_res.message;
        } else if (current_password.length > 0 && new_password.length > 0) {
            // change password
            const change_pass = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ current_password: current_password, new_password: new_password }), credentials: "include" });
            const change_pass_res = await change_pass.json();
            status_msg = change_pass_res.message;
        } else if (new_email.length > 0 && current_password.length > 0) {
            // change email
            const newemail_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ new_email: new_email, current_password: current_password }), credentials: "include" });
            const newemail_res = await newemail_req.json();
            status_msg = newemail_res.message;
        } else if (cloudflare_api.length > 0) {
            // change cloudflare api token
            const cloudflareapi_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ cloudflare_api: cloudflare_api }), credentials: "include" });
            const cloudflareapi_res = await cloudflareapi_req.json();
            status_msg = cloudflareapi_res.message;
        } else if (ssh_pubkey.length > 0) {
            // add/remove ssh public keys
            const sshpubkey_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ ssh_pubkey: ssh_pubkey }), credentials: "include" });
            const sshpubkey_res = await sshpubkey_req.json();
            status_msg = sshpubkey_res.message;
        } else if (twofa != null) {
            // parse user ssh public keys
            const sshfetch_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ ssh_pubkey: "fetch" }), credentials: "include" });
            const sshfetch_res = await sshfetch_req.json();
            setSSHPubKey(sshfetch_res.ssh_pubkeys);

            if (twofa == "enable") {
                // enable 2FA
                const enable_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ twofactor: "enable" }), credentials: "include" });
                const enable_res = await enable_req.json();
                if (enable_res.secret) {
                    setQRCodeValue(`otpauth://totp/admin?secret=${enable_res.secret}&issuer=SelfVMHost`);
                    setTwoFactorSecret(enable_res.secret);
                }
                status_msg = enable_res.message;
                setHasTwoFactor(true);
            } else if (twofa == "disable") {
                // disable 2FA
                const disable_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ twofactor: "disable" }), credentials: "include" });
                const disable_res = await disable_req.json();
                status_msg = disable_res.message;
                setHasTwoFactor(false);
            } else if (twofa == "check") {
                // check if 2FA is enabled
                const checktwofa_req = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ twofactor: "check" }), credentials: "include" });
                const checktwofa_res = await checktwofa_req.json();
                if (checktwofa_res.twofactor) {
                    setHasTwoFactor(true);
                } else {
                    setHasTwoFactor(false);
                }
                setCurrentEmail(checktwofa_res.email);
                setLoginHistory(JSON.parse(checktwofa_res.login_history));
                return;
            }
        }

        showStatus(true);
        setStatusMessage(status_msg);
        await sleep(2000);
        showStatus(false);

        // clear all inputs
        setNewUsername("");
        setCurrentPassword("");
        setNewPassword("");
        setCloudflareAPI("");
    }
    
    useEffect(() => {
        saveSettings("check");
    }, [username]);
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
                                <input type="text" placeholder={current_email} onChange={(e) => setNewEmail(e.target.value)} />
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
                                    {has_twofactor ? (<><button class="flex gap-2" onClick={() => saveSettings("disable")}><Lock width="16" />Disable 2FA</button></>)
                                        : (<><button onClick={() => saveSettings("enable")}>Enable 2FA</button></>)}
                                </div>
                            </div>

                            {/* Two Factor Settings */}
                            <div class={`${twofactor_secret ? 'flex' : 'hidden'} items-center bg-(--darker-bg) rounded-lg border border-(--main-border) p-4`}>
                                <div class="flex flex-col">
                                    <p class="break-all">Your 2FA secret is: <b>{twofactor_secret}</b></p>
                                    <small>Import it manually (e.g. through Google Authenticator) by copy-pasting this secret, or scan this QR code below.</small>
                                    <QRCode class="mt-5 " size="128" value={qr_code} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Hosting Related Settings */}
                    <div class="flex flex-col gap-10">
                        <h1 class="font-bold">Hosting</h1>
                        <div class="flex flex-col gap-5">
                            <h2>Cloudflare Tunnel</h2>
                            <div>
                                <div class="flex items-center justify-between mb-2 max-sm:gap-10">
                                    <p>API Key: </p>
                                    <input type="text" placeholder="ey365a2......" onChange={(e) => setCloudflareAPI(e.target.value)} />
                                </div>
                                <small>You can get your API key at <a href="https://dash.cloudflare.com/profile/api-tokens" class="link">https://dash.cloudflare.com/profile/api-tokens</a></small>
                            </div>

                            <h2>SSH Public Keys</h2>
                            <div>
                                <div class="flex flex-col mb-2 max-sm:gap-10">
                                    <textarea type="text" placeholder="ssh-rsa AAAAB3NzaC1yc2EAAAABJQAAAIBmhLUTJiP == username-20060227" value={ssh_pubkey} onChange={(e) => setSSHPubKey(e.target.value)} />
                                </div>
                                <small>Enter each one on a new line</small>
                            </div>
                        </div>
                    </div>

                    {/* Logged-in sessions */}
                    <div class="flex flex-col gap-10">
                        <h1 class="font-bold">Logged-in sessions</h1>
                        <div class="flex flex-col gap-5">
                            {console.log(login_history)}
                            {login_history.length > 0 ? (<>
                                <div class="flex flex-col gap-4">
                                    <div className="overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>User-Agent</th>
                                                    <th>IP / Location</th>
                                                    <th>Last login</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(() => {
                                                    if (login_history) {
                                                        let session_rows = [];

                                                        Object.entries(login_history).reverse().forEach(([session_key, session_row]) => {
                                                            session_rows.push(
                                                                <tr key={session_key} className="max-sm:text-sm">
                                                                    <td>{(session_row.user_agent).substring(0, 35)}</td>
                                                                    <td>{session_row.ip_location}</td>
                                                                    <td>{Math.floor((Date.now() - new Date(session_row.date).getTime()) / 86400000) >= 1 ? `${Math.floor((Date.now() - new Date(session_row.date).getTime()) / 86400000)} days ago` : Math.floor((Date.now() - new Date(session_row.date).getTime()) / 3600000) >= 1 ? `${Math.floor((Date.now() - new Date(session_row.date).getTime()) / 3600000)} hours ago` : Math.floor((Date.now() - new Date(session_row.date).getTime()) / 60000) >= 1 ? `${Math.floor((Date.now() - new Date(session_row.date).getTime()) / 60000)} minutes ago` : "Now"}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        });

                                                        return session_rows;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                    <small>Only 5 recent login sessions are saved.</small>
                                </div>
                            </>) : (<>
                                <p class="self-center text-current/80">No login history</p>
                            </>)}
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