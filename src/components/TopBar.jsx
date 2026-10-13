import { useState } from "react";

function TopBar({ selected, username }) {
    const [showAdmin, setShowAdmin] = useState(false);

    async function checkAdmin() {
        const check_request = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: true }), credentials: 'include' })
        const check_result = await check_request.json();

        if (check_result.status == "ok") {
            setShowAdmin(true);
        }
    }

    checkAdmin();
    return (
        <>
            <div className="flex justify-center">
                <div className="flex justify-around w-full mt-5 mx-5 rounded-full p-2 px-5 gap-5 bg-[#432818] border border-[#BB9457] max-sm:flex-col max-sm:rounded-4xl">
                    {showAdmin ? (<a className={`nav_btn ${selected === "admin_overview" ? "selected" : ""}`} href="/admin">Admin Overview</a>) : ''}
                    <a className={`nav_btn ${selected === "services" ? "selected" : ""}`} href="/dashboard">My Services</a>
                    <a className={`nav_btn ${selected === "settings" ? "selected" : ""}`} href="/settings">Settings</a>
                    <a className="nav_btn" onClick={() => document.location = '/user.php?logout'}>Log out</a>
                    <a className="flex items-center font-black max-sm:mb-2 max-sm:ml-4">{username}</a>
                </div>
            </div>
        </>
    )
}

export default TopBar