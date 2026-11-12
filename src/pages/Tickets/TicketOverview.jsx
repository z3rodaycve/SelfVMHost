import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";

import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';
import Modal from "../../components/Modal.jsx";

import { ChevronLeft } from 'lucide-react';
function TicketOverviewPage() {
    const navigate = useNavigate();

    const username = UseCheckSession(); // check for session
    const { uid } = useParams(); // uuid parameter from url

    const [modal_type, setModalType] = useState(null);
    const [modal_id, setModalId] = useState(null);

    const [ticket_info, setTicketInfo] = useState(null);

    function openModal(modal_type, id) {
        setModalType(modal_type);
        setModalId(id);
    }

    async function parseTicket() {
        const ticket_request = await fetch("http://localhost/selfvmhost/backend/tickets/ticket_info.php", { method: "POST", body: new URLSearchParams({ uid: uid }), credentials: "include" });
        const ticket_result = await ticket_request.json();
        if (ticket_result.status == "ok") {
            setTicketInfo(JSON.parse(ticket_result.ticket)[0]);
        } else {
            setTicketInfo("error");
        }
    }

    useEffect(() => {
        parseTicket();
    }, []);
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />
                <div class="flex flex-col justify-center mt-10">
                    <div class="flex items-center gap-3 ml-5 mt-10" onClick={() => navigate('/tickets')}>
                        <button><ChevronLeft width="32" /></button>
                        <span class="opacity-50">Go back</span>
                    </div>

                    {/* Modal */}
                    {modal_type ? (<><Modal modal_type={modal_type} id={modal_id} onClose={() => { setModalType(null); setModalId(null); }} /></>) : ''}

                    {ticket_info == null ? (<>
                        <div class="mt-[25vw] mx-5 pt-5 px-5 pb-2 bg-(--main-bg) border border-(--main-border) rounded-lg">
                            <div class="flex items-center gap-20 max-sm:flex-col max-sm:gap-5">
                                <div class="loader"></div>
                                <p>Loading your support ticket.</p>
                            </div>
                            <small class="flex justify-end text-current/40">UID: {uid}</small>
                        </div>
                    </>) : ticket_info == "error" ? (<>
                        <div class="mt-[25vw] mx-5 bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                            <p>Could not find ticket with the provided UID.</p>
                            <p>Try again later.</p>
                        </div>
                    </>) : (<>
                        <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                            <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                                <div>
                                    <h1 class="font-bold">Ticket #{uid}</h1>
                                    <span class="flex items-center">Status:
                                        {ticket_info.status == "no_reply" ? (<><div class="status_ico down mx-2"></div>No reply yet</>) : ticket_info.status == "closed" ? (<><div class="status_ico red mx-2"></div>Closed</>) : ticket_info.status == "replied" ? (<><div class="status_ico down mx-2"></div>Waiting on reply</>) : ''}
                                    </span>
                                </div>

                                <div class="flex flex-col gap-5">
                                    <div class="flex flex-col">
                                        <p>*Ticket owner:</p>
                                        <input type="text" class="sm:w-[50vw] max-sm:w-full" value={ticket_info.owner} disabled />
                                    </div>
                                    <div class="flex flex-col">
                                        <p>*Ticket subject:</p>
                                        <input type="text" class="sm:w-[50vw] max-sm:w-full" value={ticket_info.subject} disabled />
                                    </div>
                                    <div class="flex flex-col">
                                        <p>Affected service:</p>
                                        <input type="text" class="sm:w-[50vw] max-sm:w-full" value={ticket_info.affected_service} disabled />
                                    </div>
                                    <div class="flex flex-col">
                                        <p>*More information:</p>
                                        <textarea type="text" class="sm:w-[50vw] max-sm:w-full" value={ticket_info.more_info} disabled />
                                    </div>
                                </div>

                                {/* Ticket replies */}
                                <div class="flex flex-col gap-5">
                                    <h2 class="font-bold">Ticket replies</h2>
                                    <div class="flex flex-col gap-2.5">
                                        {(() => {
                                            if (ticket_info?.ticket_replies) {
                                                let ticket_replies = [];
                                                const all_ticket_replies = JSON.parse(ticket_info.ticket_replies);

                                                if (!all_ticket_replies || Object.keys(all_ticket_replies).length < 1) {
                                                    return (<><p class="text-center text-current/90">No replies yet.</p></>);
                                                }

                                                Object.values(all_ticket_replies).forEach(reply_row => {
                                                    ticket_replies.push(
                                                        <div key={reply_row.id} class="flex flex-col gap-5 bg-(--main-bg) border border-(--main-border) p-3 rounded-xl">
                                                            <div class="flex justify-between">
                                                                <span class="font-semibold">{reply_row.sender}</span>
                                                                <small>{reply_row.date}</small>
                                                            </div>
                                                            <span>{reply_row.message}</span>
                                                        </div>
                                                    );
                                                });

                                                return ticket_replies;
                                            } else {
                                                return <p className="text-center text-current/90">No replies yet.</p>
                                            }
                                        })()}
                                    </div>
                                </div>
                                <div class="flex flex-col gap-2.5">
                                    <button onClick={() => openModal("reply_ticket")}>Reply to ticket</button>
                                    <button>Close ticket</button>
                                    <button>Save transcript to email</button>
                                </div>
                            </div>
                        </div>
                    </>)}
                </div>
            </div>
        </>
    );
}

export default TicketOverviewPage