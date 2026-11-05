import { useNavigate } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

function TicketsPage() {
    const navigate = useNavigate();
    const username = UseCheckSession(); // check for session
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                        <div>
                            <h1 class="font-bold">Tickets</h1>
                            <span>Experiencing issues with your virtual machines / need few other ports forwarded?</span>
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
                                        <tr className="max-sm:text-sm">
                                            <td><a class="link" href="/ticket/1556729">1556729</a></td>
                                            <td>"SSH access does not work"</td>
                                            <td>11/4/2026 17:40 (hour ago)</td>
                                            <td>No reply</td>
                                        </tr>
                                        <tr className="max-sm:text-sm">
                                            <td><a class="link" href="/ticket/1556728">1556728</a></td>
                                            <td>"Machine won't boot"</td>
                                            <td>11/4/2026 13:40 (4 hours ago)</td>
                                            <td>Answered</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <button onClick={() => navigate('/new_ticket')}>Create new ticket</button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default TicketsPage