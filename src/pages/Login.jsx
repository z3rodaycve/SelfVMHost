import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import UseCheckSession from '../components/CheckSession.jsx';

import '../index.css';

function LoginPage() {
  const navigate = useNavigate();

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const [show_status, showStatus] = useState(false);
  const [status_message, setStatusMessage] = useState("");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [brand_name, setBrandName] = useState("");

  async function Login() {
    const login_response = await fetch("/backend/login.php", { method: "POST", body: new URLSearchParams({ username: username, password: password }), credentials: "include" });
    const login_result = await login_response.json();
    if (login_result.two_factor_required) {
      navigate('/two_factor');
    } else if (login_result.status == "ok") {
      setPassword("");
      navigate('/dashboard');
    } else {
      showStatus(true);
      setStatusMessage(login_result.message);
      await sleep(3000);
      showStatus(false);
    }
  };

  UseCheckSession();
  useEffect(() => {
    const checkSession = async () => {
      const brand_result = await fetch("/backend/user.php", { method: "POST", body: new URLSearchParams({ get_brand: true }) });
      const brand_response = await brand_result.json();
      setBrandName(brand_response.brand_name || "");
      document.title = `${brand_response.brand_name || ""} - Login`;
    };
    checkSession();
  }, []);

  return (
    <>
      <div class="flex justify-center p-4">
        <div class="flex flex-col justify-center window w-[90vw] max-w-150 py-5">
          <div class="flex flex-col items-center">
            <h1 class="font-bold">{brand_name}</h1>
            <p>Login to your personal account</p>
          </div>
          {/* Status Message */}
          <div class={`${show_status ? "block" : "hidden"} px-10 mt-5`}>
            <div class="bg-(--darker-bg) rounded-lg border border-(--main-border) p-4">
              <p>{status_message}</p>
            </div>
          </div>
          <div class="flex flex-col gap-3 px-10 my-5">
            <div class="flex flex-col gap-2">
              <p>Username:</p>
              <input class="w-full" type="text" placeholder="root" onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div class="flex flex-col gap-2">
              <p>Password:</p>
              <input class="w-full" type="password" placeholder="********" onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div class="flex flex-col gap-3 items-center mt-2">
              <button class="w-40" onClick={Login}>Log in</button>
              <a class="opacity-80">No account? <u>Request one from your admin</u></a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default LoginPage
