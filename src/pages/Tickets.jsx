import { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

function TicketsPage() {
    const navigate = useNavigate();
    const username = UseCheckSession(); // check for session

    const [tickets, setTickets] = useState(null);

    async function parseTicketQuery() {
        const query_request = await fetch("http://localhost/selfvmhost/backend/tickets/ticket_query.php", { credentials: "include" });
        const query_result = await query_request.json();

        let tickets = JSON.parse(query_result.opened_tickets);
        const closed_tickets = JSON.parse(query_result.closed_tickets);

        tickets = tickets.concat(closed_tickets);
        setTickets(tickets);
    }

    useEffect(() => {
        parseTicketQuery();
    }, []);
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                {tickets == null ? (<>
                    <div class="mt-[25vw] mx-5 pt-5 px-5 pb-2 bg-(--main-bg) border border-(--main-border) rounded-lg">
                        <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                            <div class="loader"></div>
                            <p>Loading your support tickets.</p>
                        </div>
                    </div>
                </>) : (<>
                    <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                        <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                            <div>
                                <h1 class="font-bold">Tickets</h1>
                                <span>Experiencing issues with your services / need few other ports forwarded?</span>
                            </div>

                            <div>
                                <h2>Tickets history</h2>
                                <div className="max-w-[80vw] min-w-full m-auto overflow-x-auto rounded-lg mt-5 border border-(--main-border)">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Subject</th>
                                                <th>Open date</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(() => {
                                                if (tickets) {
                                                    let all_tickets = [];

                                                    if (tickets.length < 1) {
                                                        return (<><p class="text-center text-current/90">No opened tickets yet.</p></>);
                                                    }

                                                    tickets.forEach(ticket_rows => {
                                                        all_tickets.push(
                                                            <tr key={ticket_rows.id} className="max-sm:text-sm">
                                                                <td><a href={`/ticket/${ticket_rows.id}`} class="link">{ticket_rows.id}</a></td>
                                                                <td>{(ticket_rows.subject).substring(0, 15) + "..."}</td>
                                                                <td>{ticket_rows.open_date}</td>
                                                                <td>{ticket_rows.status}</td>
                                                            </tr>
                                                        );
                                                    });

                                                    return all_tickets;
                                                }
                                            })()}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <button onClick={() => navigate('/new_ticket')}>Create new ticket</button>
                        </div>
                    </div>
                </>)}
            </div>
        </>
    );
}

export default TicketsPage