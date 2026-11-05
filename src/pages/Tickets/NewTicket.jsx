import TopBar from "../../components/TopBar.jsx";
import UseCheckSession from '../../components/CheckSession.jsx';

function NewTicketPage() {
    const username = UseCheckSession(); // check for session
    return (
        <>
            <div class="md:flex md:flex-col md:items-center w-full min-w-0 pb-10">
                <TopBar selected="help" username={username} />

                <div class="flex flex-col justify-center gap-15 mt-15 px-5">
                    <div class="flex flex-col gap-15 md:max-w-[50vw] sm:max-w-[60vw] m-auto">
                        <div>
                            <h1 class="font-bold">New Ticket</h1>
                        </div>

                        <div class="flex flex-col gap-5">
                            <div class="flex flex-col">
                                <p>*Username:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" value={username} disabled />
                            </div>
                            <div class="flex flex-col">
                                <p>*Ticket subject:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="SSH is not working on my machine" />
                            </div>
                            <div class="flex flex-col">
                                <p>Affected service:</p>
                                <input type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="Service UUID / other useful information" />
                            </div>
                            <div class="flex flex-col">
                                <p>*More information:</p>
                                <textarea type="text" class="sm:w-[50vw] max-sm:w-[80vw]" placeholder="Hello, I am having issues with connecting to my machine via SSH. Can you take a look at it? UUID: 70e43530..." />
                            </div>
                        </div>

                        <button>Create new ticket</button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default NewTicketPage