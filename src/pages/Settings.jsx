import TopBar from "../components/TopBar.jsx";

import { Lock } from 'lucide-react';

function SettingsPage() {
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="settings" />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    {/* User Settings */}
                    <div class="flex flex-col gap-10">
                        <h1 class="font-bold">User Settings</h1>
                        <div class="flex flex-col gap-5">
                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>Username: </p>
                                <input type="text" placeholder="username" />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>Current Password: </p>
                                <input type="password" placeholder="********" />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>New Password: </p>
                                <input type="password" placeholder="********" />
                            </div>

                            <div class="flex items-center justify-between max-sm:gap-10">
                                <p>2FA: </p>
                                <div class="flex gap-2">
                                    <button>Enable 2FA</button>
                                    <button class="flex gap-2"><Lock width="16"/>Disable 2FA</button>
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
                                        <input type="text" placeholder="ey365a2......" />
                                    </div>
                                    <small>You can get your API key at <a href="https://dash.cloudflare.com/profile/api-tokens" class="link">https://dash.cloudflare.com/profile/api-tokens</a></small>
                                </div>
                            </div>

                            <div class="mt-10">
                                <button class="w-full">Save Changes</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default SettingsPage