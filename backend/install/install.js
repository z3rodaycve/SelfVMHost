const error_message = document.querySelector(".error_message");
const error_text = document.getElementById("error_text");

function showError(message) {
    error_message.style.display = "block";
    error_text.textContent = message;
}

function hideError() {
    error_message.style.display = "none";
}

async function sendStage() {
    hideError();

    const stage = document.getElementById("stage").value;
    let data = {};

    switch (stage) {
        // Stage 1
        case "database_config":
            const database_host = document.getElementById("db_host").value.trim();
            const database_username = document.getElementById("db_user").value.trim();
            const database_password = document.getElementById("db_pass").value;
            const database_name = document.getElementById("db_name").value.trim();

            if (database_host.length == 0 || database_username.length == 0 || database_name.length == 0) {
                showError("Please fill out all input boxes to continue.");
                return;
            }

            data = {
                stage: stage,
                db_host: database_host,
                db_user: database_username,
                db_pass: database_password,
                db_name: database_name
            };
            break;

        // Stage 2
        case "brand_customization":
            const brand_name = document.getElementById("brand_name").value.trim();
            const brand_logo = document.getElementById("brand_logo").value.trim();
            const panel_domain = document.getElementById("panel_domain").value.trim();
            const ssl = document.querySelector("input[name='usessl']:checked").value;

            if (brand_name.length == 0 || panel_domain.length == 0) {
                showError("Please fill out all input boxes to continue.");
                return;
            }

            data = {
                stage: stage,
                brand_name: brand_name,
                brand_logo: brand_logo,
                panel_domain: panel_domain,
                usessl: ssl ? ssl.value : ""
            }
            break;

        // Stage 3
        case "proxmox_configuration":
            const proxmox_node = document.getElementById("proxmox_node").value.trim();
            const proxmox_hostname = document.getElementById("proxmox_hostname").value.trim();
            const proxmox_username = document.getElementById("proxmox_username").value.trim();
            const proxmox_token = document.getElementById("proxmox_token").value.trim();
            const proxmox_token_value = document.getElementById("proxmox_token_value").value.trim();
            const proxmox_prefix = document.getElementById("proxmox_prefix").value.trim();
            const proxmox_vmidrange = document.getElementById("proxmox_vmidrange").value.trim();

            if (proxmox_node.length == 0 || proxmox_hostname.length == 0 || proxmox_username.length == 0 || proxmox_token.length == 0 || proxmox_token_value.length == 0 || proxmox_prefix.length == 0 || proxmox_vmidrange.length == 0) {
                showError("Please fill out all input boxes to continue.");
                return;
            }

            data = {
                stage: stage,
                proxmox_node: proxmox_node,
                proxmox_hostname: proxmox_hostname,
                proxmox_username: proxmox_username,
                proxmox_token: proxmox_token,
                proxmox_token_value: proxmox_token_value,
                proxmox_prefix: proxmox_prefix,
                proxmox_vmidrange: proxmox_vmidrange,
                proxmox_templates: JSON.stringify(window.templates)
            }

            if (window.templates.length == 0) {
                showError("Please add at least one Proxmox OS template.");
                return;
            }

            break;

        // Stage 4
        case "cloudflare_setup":
            const cloudflare_api = document.getElementById("cloudflare_api").value.trim();
            const cloudflare_accountid = document.getElementById("cloudflare_accountid").value.trim();
            const cloudflare_zoneid = document.getElementById("cloudflare_zoneid").value.trim();
            const cloudflare_tunnelid = document.getElementById("cloudflare_tunnelid").value.trim();
            const cloudflare_domain = document.getElementById("cloudflare_domain").value.trim();

            if (cloudflare_api == 0 || cloudflare_accountid == 0 || cloudflare_zoneid == 0 || cloudflare_tunnelid == 0 || cloudflare_domain == 0) {
                showError("Please fill out all input boxes to continue.");
                return;
            }

            data = {
                stage: stage,
                cloudflare_api: cloudflare_api,
                cloudflare_accountid: cloudflare_accountid,
                cloudflare_zoneid: cloudflare_zoneid,
                cloudflare_tunnelid: cloudflare_tunnelid,
                cloudflare_domain: cloudflare_domain
            }
            break;

        // Stage 5
        case "mailing_setup":
            const mailtrap_api = document.getElementById("mailtrap_api").value.trim();
            const mailtrap_sender = document.getElementById("mailtrap_sender").value.trim();

            if (mailtrap_api != "") {
                if (mailtrap_sender == "") {
                    showError("Enter your Mailtrap sender email. (if you wish to use SMTP, remove Mailtrap API)");
                    return;
                }

                data = {
                    stage: stage,
                    mailtrap_api: mailtrap_api,
                    mailtrap_sender: mailtrap_sender
                }

            } else {
                const smtp_host = document.getElementById("smtp_host").value.trim();
                const smtp_port = document.getElementById("smtp_port").value.trim();
                const smtp_username = document.getElementById("smtp_username").value.trim();
                const smtp_password = document.getElementById("smtp_password").value.trim();

                if (smtp_host == "" || smtp_port == 0 || smtp_username == "") {
                    showError("Please fill out all input boxes to continue.");
                    return;
                }

                data = {
                    stage: stage,
                    smtp_host: smtp_host,
                    smtp_port: Number(smtp_port),
                    smtp_username: smtp_username,
                    smtp_password: smtp_password
                }
            }

            break;
        
        // Stage 6 (final)
        case "admin_account":
            const username = document.getElementById("account_username").value.trim();
            const password = document.getElementById("account_password").value.trim();
            const email = document.getElementById("account_email").value.trim();

            if (username == "" || password == "" || email == "") {
                showError("Please fill out all input boxes to continue.");
                return;
            }

            data = {
                stage: stage,
                username: username,
                password: password, 
                email: email
            };
            break;

        default:
            showError("Invalid installation stage. Please try again later");
            break;
    }

    try {
        const request = await fetch("backend/install.php", { method: "POST", body: new URLSearchParams(data) });
        const response = await request.json();
        if (!request.ok || response.status === "error") {
            showError(response.message || "An unexpected server error occurred.");
            return;
        }

        if (response.status === "ok" && response.redirect) {
            window.location.href = response.redirect;
        } else {
            showError("The server returned an unexpected response.");
            return;
        }

    } catch (error) {
        console.error("Installation error:", error);
        showError("Could not communicate with the installation server. Check console for more information.");
    }
}