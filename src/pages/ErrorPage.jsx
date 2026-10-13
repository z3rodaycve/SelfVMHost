import { useNavigate, useLocation } from 'react-router-dom';

import TopBar from "../components/TopBar.jsx";
import UseCheckSession from '../components/CheckSession.jsx';

import { ChevronLeft } from 'lucide-react';

function ErrorPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const username = UseCheckSession(); // check for session
    
    const text = location.state?.text || "Could not find the page specified";
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar username={username} />
                <div class="flex flex-col justify-center gap-15 mt-15">
                    <div class="flex items-center gap-3 ml-5 mt-10" onClick={() => navigate('/dashboard')}>
                        <button><ChevronLeft width="32" /></button>
                        <span class="opacity-50">Go back</span>
                    </div>
                    <div class="bg-(--main-bg) rounded-xl border border-(--main-border) p-4">
                        <p>{text}</p>
                    </div>
                </div>
            </div>
        </>
    )
}

export default ErrorPage