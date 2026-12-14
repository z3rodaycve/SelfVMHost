import { useState, useEffect } from "react";

import { TextAlignJustify } from 'lucide-react';
import { LogOut } from 'lucide-react';

function TopBar({ selected, username }) {
    const [showAdmin, setShowAdmin] = useState(false);
    const [menu_show, showMenu] = useState(false);
    const [show_ticketnav, setShowTicketNav] = useState('');

    // Brand customization options
    const [brand_name, setBrandName] = useState();
    const [brand_logo, setBrandLogo] = useState();

    const tabs = [
        {"tab": "admin_overview", "tab_header": "Admin Overview"},
        {"tab": "services", "tab_header": "My Services"},
        {"tab": "settings", "tab_header": "Settings"},
        {"tab": "help", "tab_header": "Help"}
    ];

    async function checkAdmin() {
        const check_request = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: true }), credentials: 'include' })
        const check_result = await check_request.json();

        setBrandName(check_result.brand_name || "");
        setBrandLogo(check_result.brand_logo || "");
        setShowAdmin(check_result.status === "ok" && check_result.admin === true);
        
        const current_tab = tabs.find(tab => tab.tab == selected);
        document.title = `${check_result.brand_name} - ${current_tab.tab_header}`;
    }

    useEffect(() => {
        checkAdmin();
    }, []);
    return (
        <>
            <div className="flex justify-center">
                <div className="flex flex-col w-full mt-5 mx-5">

                    <div className={`${show_ticketnav ? "border-x border-t rounded-t-4xl" : "border rounded-full max-md:rounded-4xl"} flex justify-around w-full p-2 px-5 gap-5 bg-(--main-bg) border-(--main-border) max-md:flex-col`}>
                        <div class="flex gap-5 items-center justify-center">
                            {brand_logo != "" ? (<img src={brand_logo} onError={() => setBrandLogo("")} class="w-30" />) : (<a class="font-black text-2xl" href="/">{brand_name}</a>)}
                            <TextAlignJustify w="8" class="md:hidden" onClick={() => showMenu(!menu_show)} />
                        </div>
                        
                        <div class={`max-md:flex-col items-center max-md:items-start gap-2 ${menu_show ? 'flex' : 'max-md:hidden md:flex'}`}>
                            {showAdmin ? (<a className={`nav_btn ${selected === "admin_overview" ? "selected" : ""}`} href="/admin">{tabs[0].tab_header}</a>) : ''}
                            <a className={`nav_btn ${selected === "services" ? "selected" : ""}`} href="/dashboard">{tabs[1].tab_header}</a>
                            <a className={`nav_btn ${selected === "settings" ? "selected" : ""}`} href="/settings">{tabs[2].tab_header}</a>
                            <a className={`nav_btn ${selected === "help" ? "selected" : ""}`} onClick={() => setShowTicketNav(!show_ticketnav)}>{tabs[3].tab_header}</a>
                            <div class={`${show_ticketnav ? "max-md:hidden md:flex" : "flex"} items-center ml-2.5 gap-2 max-sm:self-center`}>
                                <a className="flex font-black max-sm:mb-2 max-sm:ml-4 max-sm:mt-2">{username}</a>
                                <a className="nav_btn flex items-center gap-2" onClick={() => document.location = '/backend/user.php?logout'}><LogOut width="18" />Log out</a>
                            </div>
                        </div>
                    </div>
                    
                    <div class={`${show_ticketnav ? "flex" : "hidden"} w-full justify-center`}>
                        <div class="flex max-md:flex-col max-md:items-start items-center justify-center w-full bg-(--main-bg) border-b border-x border-(--main-border) p-2 px-5 gap-10 max-md:gap-2.5 rounded-b-4xl">
                            <h2 class="font-bold max-md:mt-2 self-center">Tickets</h2>

                            <div class="flex max-md:flex-col gap-2">
                                {showAdmin ? (<a className="nav_btn" href="/all_tickets">Ticket query</a>) : ''}
                                <a className="nav_btn" href="/tickets">Tickets</a>
                                <a className="nav_btn" href="/uptime">Uptime</a>
                            </div>

                            <div class={`${show_ticketnav ? "max-md:flex max-md:mt-2.5 md:hidden" : "hidden"} items-center ml-2.5 gap-2 max-sm:self-center`}>
                                <a className="flex font-black max-sm:mb-2 max-sm:ml-4 max-sm:mt-2">{username}</a>
                                <a className="nav_btn flex items-center gap-2" onClick={() => document.location = '/user.php?logout'}><LogOut width="18" />Log out</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default TopBar
