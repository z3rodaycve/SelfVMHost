import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';

function NewTicketPage() {
    const navigate = useNavigate();
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");

    const username = UseCheckSession(); // check for session

    //                  Helper Functions
    async function setStatus(message) {
        showStatus(true);
        setStatusMessage(message);
        await sleep(3000);
        showStatus(false);
    }

    /* Ticket */
    const [ticket_subject, setTicketSubject] = useState("");
    const [ticket_affectedservice, setTicketAffectedService] = useState("");
    const [ticket_moreinfo, setTicketMoreInfo] = useState("");

    async function createTicket() {
        const ticket_query = await fetch("http://localhost/selfvmhost/backend/tickets/create_ticket.php", { method: "POST", body: new URLSearchParams({ subject: ticket_subject, more_info: ticket_moreinfo, affected_service: ticket_affectedservice }), credentials: "include" });
        const ticket_result = await ticket_query.json();
        if (ticket_result.status == "ok") {
            navigate(`/ticket/${ticket_result.ticket_id}`);
        } else {
            setStatus(ticket_result.message);
        }
    }
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} my-5 w-[80vw] 2xl:w-[30vw]`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    
                    <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                        <div>
                            <h1 class="font-bold">New Ticket</h1>
                        </div>

                        <div class="flex flex-col gap-5">
                            <div class="flex flex-col">
                                <p>*Username:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" value={username ?? ""} disabled />
                            </div>
                            <div class="flex flex-col">
                                <p>*Ticket subject:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="SSH is not working on my machine" value={ticket_subject} onChange={(e) => setTicketSubject(e.target.value)} />
                            </div>
                            <div class="flex flex-col">
                                <p>Affected service:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="Service UUID / other useful information" value={ticket_affectedservice} onChange={(e) => setTicketAffectedService(e.target.value)} />
                            </div>
                            <div class="flex flex-col">
                                <p>*More information:</p>
                                <textarea type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="Hello, I am having issues with connecting to my machine via SSH. Can you take a look at it? UUID: 70e43530..." value={ticket_moreinfo} onChange={(e) => setTicketMoreInfo(e.target.value)} />
                            </div>
                        </div>

                        <button onClick={createTicket}>Create new ticket</button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default NewTicketPage