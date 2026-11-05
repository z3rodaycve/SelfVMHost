import { useState } from "react";
import { useParams } from "react-router-dom";

import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';
import Modal from "../../components/Modal.jsx";

function TicketOverviewPage() {
    const username = UseCheckSession(); // check for session
    const { uid } = useParams(); // uuid parameter from url

    const [modal_type, setModalType] = useState(null);
    const [modal_id, setModalId] = useState(null);

    function openModal(modal_type, id) {
        setModalType(modal_type);
        setModalId(id);
    }
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                {/* Modal */}
                {modal_type ? (<><Modal modal_type={modal_type} id={modal_id} onClose={() => { setModalType(null); setModalId(null); }} /></>) : ''}

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                        <div>
                            <h1 class="font-bold">Ticket #{uid}</h1>
                            <span class="flex items-center">Status: <div class="status_ico down mx-2"></div>Waiting on your action</span>
                        </div>

                        <div class="flex flex-col gap-5">
                            <div class="flex flex-col">
                                <p>*Ticket owner:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-full" value="user1" disabled />
                            </div>
                            <div class="flex flex-col">
                                <p>*Ticket subject:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-full" value="SSH is not working on my machine" disabled />
                            </div>
                            <div class="flex flex-col">
                                <p>Affected service:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-full" value="70e43530-5a1c-4e30-9820-f2dc2a784ee7" disabled />
                            </div>
                            <div class="flex flex-col">
                                <p>*More information:</p>
                                <textarea type="text" class="sm:w-[50vw] max-sm:w-full" value="Hello, I am having issues with connecting to my machine via SSH. Can you take a look at it? UUID: 70e43530..." disabled />
                            </div>
                        </div>

                        {/* Ticket replies */}
                        <div class="flex flex-col gap-5">
                            <h2 class="font-bold">Ticket replies</h2>
                            <div class="flex flex-col gap-2.5">
                                <div class="flex flex-col gap-5 bg-(--main-bg) border border-(--main-border) p-3 rounded-xl">
                                    <div class="flex justify-between">
                                        <span class="font-semibold">support</span>
                                        <small>11/5/2026 18:11:22</small>
                                    </div>
                                    <span>Hello, it seems that the issue is fixed now. Can you go ahead and try it?</span>
                                </div>
                                <div class="flex flex-col gap-5 bg-(--main-bg) border border-(--main-border) p-3 rounded-xl">
                                    <div class="flex justify-between">
                                        <span class="font-semibold">user1</span>
                                        <small>11/5/2026 17:57:19</small>
                                    </div>
                                    <span>I am using Windows 11 Pro with cloudflared installed.</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex flex-col gap-2.5">
                            <button onClick={() => openModal("reply_ticket")}>Reply to ticket</button>
                            <button>Close ticket</button>
                            <button>Save transcript to email</button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default TicketOverviewPage