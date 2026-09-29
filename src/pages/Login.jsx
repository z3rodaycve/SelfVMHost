import '../index.css';

function LoginPage() {
  return (
    <>
      <div class="p-4">
        <div class="flex flex-col justify-center window w-[90vw] max-w-150 py-5">
          <div class="flex flex-col items-center">
            <h1 class="font-bold">SelfVMHost</h1>
            <p>Login to your personal account</p>
          </div>
          <div class="flex flex-col gap-3 px-10 my-5">
            <div class="flex flex-col gap-2">
              <p>Username:</p>
              <input class="w-full" type="text" placeholder="root" />
            </div>
            <div class="flex flex-col gap-2">
              <p>Password:</p>
              <input class="w-full" type="password" placeholder="********" />
            </div>
            <div class="flex flex-col gap-3 items-center mt-2">
              <button class="w-40">Log in</button>
              <a class="opacity-80">No account? <u>Request one from your admin</u></a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default LoginPage