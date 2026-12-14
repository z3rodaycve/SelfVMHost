import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import UseCheckSession from '../components/CheckSession.jsx';

function TwoFactorPage() {
    const navigate = useNavigate();

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const [show_status, showStatus] = useState(false);
    const [status_message, setStatusMessage] = useState("");

    const [otp_code, setOtpCode] = useState("");
    const [brand_name, setBrandName] = useState("");

    UseCheckSession();

    async function Login2FA() {
        const login2fa_response = await fetch("/backend/login.php", { method: "POST", body: new URLSearchParams({ twofactor: otp_code.replace(/\s+/g, '') }), credentials: "include" });
        const login2fa_result = await login2fa_response.json();
        if (login2fa_result.status == "ok") {
            navigate('/dashboard');
        } else {
            showStatus(true);
            setStatusMessage(login2fa_result.message);
            await sleep(3000);
            showStatus(false);
        }
    };

    useEffect(() => {
        const checkSession = async () => {
            const brand_result = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ get_brand: true }) });
            const brand_response = await brand_result.json();
            setBrandName(brand_response.brand_name || "");
            document.title = `${brand_response.brand_name || ""} - Two-Factor Verification`;
        };
        checkSession();
    }, []);
    return (
        <>
            <div class="flex justify-center p-4">
                <div class="flex flex-col justify-center window w-[90vw] max-w-150 py-5">
                    <div class="flex flex-col items-center">
                        <h1 class="font-bold">{brand_name}</h1>
                        <p>Two-Factor Verification</p>
                        <small>Check your authenticator app for a OTP and enter it below.</small>
                    </div>
                    {/* Status Message */}
                    <div class={`${show_status ? "block" : "hidden"} px-10 mt-5`}>
                        <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
                            <p>{status_message}</p>
                        </div>
                    </div>
                    <div class="flex flex-col gap-3 px-10 my-5">
                        <div class="flex flex-col gap-2">
                            <p>Verification Code:</p>
                            <input class="w-full" type="text" placeholder="123 456" onChange={(e) => setOtpCode(e.target.value)} />
                        </div>
                        <div class="flex flex-col gap-3 items-center mt-2">
                            <button class="w-40" onClick={Login2FA}>Continue</button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default TwoFactorPage;
