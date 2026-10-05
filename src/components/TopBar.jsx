function TopBar({selected}) {
    return (
        <>
            <div className="flex justify-center">
                <div className="flex justify-around w-full mt-5 mx-5 rounded-full p-2 px-5 gap-5 bg-[#432818] border border-[#BB9457] max-sm:flex-col max-sm:rounded-4xl">
                    <a className={`nav_btn ${selected === "admin_overview" ? "selected" : ""}`} href="/admin_dashboard">Admin Overview</a>
                    <a className={`nav_btn ${selected === "services" ? "selected" : ""}`} href="/dashboard">My Services</a>
                    <a className={`nav_btn ${selected === "settings" ? "selected" : ""}`} href="/settings">Settings</a>
                    <a className="nav_btn">Log out</a>
                    <a className="flex items-center font-black max-sm:mb-2 max-sm:ml-4">Username</a>
                </div>
            </div>
        </>
    )
}

export default TopBar