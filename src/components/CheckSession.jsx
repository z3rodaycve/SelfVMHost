import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function UseCheckSession() {
    const navigate = useNavigate();
    const location = useLocation();

    const [username, setUsername] = useState();

    useEffect(() => {
        async function checkSession() {
            const services_response = await fetch("/backend/login.php", { method: "POST", body: new URLSearchParams({ session_check: true }), credentials: "include" });
            const services_result = await services_response.json();
            if (services_result.two_factor_pending) {
                if (location.pathname !== "/two_factor") {
                    navigate('/two_factor');
                }
            } else if (!services_result.username) {
                if (location.pathname != "/") {
                    navigate('/');
                }
            } else if (services_result.username && (location.pathname === "/" || location.pathname === "/register" || location.pathname === "/two_factor")) {
                navigate('/dashboard');
            } else if (services_result.message && services_result.username) {
                setUsername(services_result.username);
                if (services_result.banned) {
                    navigate('/banned', { state: { text: "Your account has been banned. Contact the administrator to appeal the ban." } });
                } else {
                    navigate('/verify-email', { state: { text: "Click the verification link that was sent to your email to verify your email address." } });
                }
            } else {
                setUsername(services_result.username);
            }
        }
        checkSession();
    }, [location.pathname]);
    return username;
}
