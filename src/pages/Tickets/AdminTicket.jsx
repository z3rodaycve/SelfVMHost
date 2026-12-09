import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';

function AdminTicketPage() {
    const navigate = useNavigate();
    const username = UseCheckSession(); // check for session
    const [allow_page, setAllowPage] = useState(false);

    const [search_query, setSearchQuery] = useState("");
    const [closed_searchquery, setClosedSearchQuery] = useState("");

    const [opened_tickets, setOpenedTickets] = useState([]);
    const [closed_tickets, setClosedTickets] = useState([]);

    async function checkIfAdmin() {
        const check_request = await fetch("http://localhost/selfvmhost/backend/user.php", { method: "POST", body: new URLSearchParams({ check_admin: true }), credentials: 'include' });
        const check_result = await check_request.json();

        if (check_result.status == "error") {
            navigate('/dashboard');
        } else if (check_result.status == "ok") {
            setAllowPage(true);
        }
    }

    async function parseTicketQuery() {
        const query_request = await fetch("http://localhost/selfvmhost/backend/tickets/ticket_query.php", { credentials: "include" });
        const query_result = await query_request.json();
        setOpenedTickets(JSON.parse(query_result.opened_tickets));
        setClosedTickets(JSON.parse(query_result.closed_tickets));
    }

    useEffect(() => {
        checkIfAdmin();
        parseTicketQuery();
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
                                    <h2>Total of <span class="font-black">{opened_tickets.length}</span> opened tickets</h2>
                                    <h3 class="text-current/50">Total of <span class="font-black">{closed_tickets.length}</span> closed/archived tickets</h3>
                                </div>

                                {/* Opened tickets */}
                                <div class="flex flex-col gap-2">
                                    <div class="flex gap-5">
                                        <h2 class="font-semibold">Opened tickets</h2>
                                        <input type="text" placeholder="Search by owner" class="w-40" value={search_query} onChange={(e) => setSearchQuery(e.target.value)}/>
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
                                                {(() => {
                                                    if (opened_tickets) {
                                                        let open_tickets = [];

                                                        if (opened_tickets.length < 1) {
                                                            return (<><p class="text-center text-current/90">No opened tickets yet.</p></>);
                                                        }

                                                        opened_tickets
                                                            .filter(opent_row =>
                                                                opent_row.owner
                                                                    .toLowerCase()
                                                                    .includes(search_query.toLowerCase().trim()))
                                                            .forEach(opent_row => {
                                                                open_tickets.push(
                                                                    <tr key={opent_row.id} className="max-sm:text-sm">
                                                                        <td><a href={`/ticket/${opent_row.id}`} class="link">{opent_row.id}</a></td>
                                                                        <td>{(opent_row.subject).substring(0,15) + "..."}</td>
                                                                        <td>{opent_row.owner}</td>
                                                                        <td>{opent_row.open_date}</td>
                                                                        <td>{opent_row.status}</td>
                                                                    </tr>
                                                                );
                                                            });

                                                        return open_tickets;
                                                    }
                                                })()}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Closed/Archived Tickets */}
                                <div class="flex flex-col gap-2">
                                    <div class="flex gap-5">
                                        <h2 class="font-semibold">Closed / Archived tickets</h2>
                                        <input type="text" placeholder="Search by owner" class="w-40" value={closed_searchquery} onChange={(e) => setClosedSearchQuery(e.target.value)} />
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
                                                {(() => {
                                                    if (closed_tickets) {
                                                        let close_tickets = [];

                                                        if (closed_tickets.length < 1) {
                                                            return (<><p class="text-center text-current/90">No closed tickets.</p></>);
                                                        }

                                                        closed_tickets.filter(opent_row =>
                                                                opent_row.subject
                                                                    .toLowerCase()
                                                                    .includes(closed_searchquery.toLowerCase().trim())
                                                            ).forEach(opent_row => {
                                                                close_tickets.push(
                                                                    <tr key={opent_row.id} className="max-sm:text-sm">
                                                                        <td><a href={`/ticket/${opent_row.id}`} class="link">{opent_row.id}</a></td>
                                                                        <td>{opent_row.subject}</td>
                                                                        <td>{opent_row.owner}</td>
                                                                        <td>{opent_row.open_date}</td>
                                                                        <td>{opent_row.status}</td>
                                                                    </tr>
                                                                );
                                                            });

                                                        return close_tickets;
                                                    }
                                                })()}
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
