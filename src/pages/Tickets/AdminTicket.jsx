import { useState, useEffect } from "react";

import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';

function AdminTicketPage() {
    const username = UseCheckSession(); // check for session
    const [allow_page, setAllowPage] = useState(false);

    async function checkIfAdmin() {
        const check_request = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: true }), credentials: 'include' });
        const check_result = await check_request.json();

        if (check_result.status == "error") {
            navigate('/dashboard');
        } else if (check_result.status == "ok") {
            setAllowPage(true);
        }
    }

    useEffect(() => {
        checkIfAdmin();
    }, []);
    return (
        <>
            {!allow_page ? '' : (
                <>
                    <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                        <TopBar selected="help" username={username} />

                        <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                            <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                                <div>
                                    <h1 class="font-bold">All tickets</h1>
                                    <h2>Total of <span class="font-black">32</span> opened tickets</h2>
                                    <h3 class="text-current/50">Total of <span class="font-black">64</span> closed/archived tickets</h3>
                                </div>

                                {/* Opened tickets */}
                                <div class="flex flex-col gap-2">
                                    <div class="flex gap-5">
                                        <h2 class="font-semibold">Opened tickets</h2>
                                        <input type="text" placeholder="Search by #, owner" class="w-40" />
                                    </div>
                                    <div className="max-w-[80vw] min-w-full m-auto overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>#</th>
                                                    <th>Subject</th>
                                                    <th>Owner</th>
                                                    <th>Open date</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr className="max-sm:text-sm">
                                                    <td><a class="link" href="/ticket/1556729">1556729</a></td>
                                                    <td>"SSH access does not work"</td>
                                                    <td>user1</td>
                                                    <td>11/4/2026 17:40 (hour ago)</td>
                                                    <td>No reply</td>
                                                </tr>
                                                <tr className="max-sm:text-sm">
                                                    <td><a class="link" href="/ticket/1556728">1556728</a></td>
                                                    <td>"Machine won't boot"</td>
                                                    <td>user3</td>
                                                    <td>11/4/2026 13:40 (4 hours ago)</td>
                                                    <td>Answered</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Closed/Archived Tickets */}
                                <div class="flex flex-col gap-2">
                                    <div class="flex gap-5">
                                        <h2 class="font-semibold">Closed / Archived tickets</h2>
                                        <input type="text" placeholder="Search by #, owner" class="w-40" />
                                    </div>
                                    <div className="max-w-[80vw] min-w-full m-auto overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>#</th>
                                                    <th>Subject</th>
                                                    <th>Owner</th>
                                                    <th>Open date</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr className="max-sm:text-sm">
                                                    <td><a class="link" href="/ticket/1556729">1556729</a></td>
                                                    <td>"SSH access does not work"</td>
                                                    <td>user1</td>
                                                    <td>11/4/2026 17:40 (hour ago)</td>
                                                    <td>Closed</td>
                                                </tr>
                                                <tr className="max-sm:text-sm">
                                                    <td><a class="link" href="/ticket/1556728">1556728</a></td>
                                                    <td>"Machine won't boot"</td>
                                                    <td>user3</td>
                                                    <td>11/4/2026 13:40 (4 hours ago)</td>
                                                    <td>Closed</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}

export default AdminTicketPage