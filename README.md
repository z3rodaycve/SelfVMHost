# SelfVMHost
Easy to use self-hosted Proxmox dashboard for deploying services to end-users.

Built using React.js (nodejs.org) + Tailwind CSS, based on __Proxmox VE PHP API__ by https://github.com/Saleh7/ProxmoxVE_PHP_API
## Features
- **Easy VPS / Web-hosting** - Create virtual machine (VPS) hosting / web-hosting services, with automated OS installation
- **Beginner-friendly service management** - Manage your services all from one place - access WebFTP, manage databases using phpMyAdmin and execute commands directly on your services without needing an active SSH connection
- **Cloudflare Tunnel Integration** - Automatically configures Cloudflare Tunnels for services, allowing end-users to access their services without directly exposing your server's public IP address
- **Resource Management** - Resize storage/vCPUs/RAM for existing services without leaving this app
- **Email Notifications** - Automatically send out emails for password resets and newly provisioned services (SMTP and Mailgun support)
- **Administration** - Administration panel for configuring services and managing end-user accounts
- **User accounts** - Each user has their own account where they see their assigned services
- **Logs** - Automatic logging system (with a scheduled cron-job to delete old logs - based on your configured log retention period)
- **Tickets** - Allows end-users to submit support tickets/request assistance directly through the application (with option to send saved copy of ticket transcripts in email-form)

## [-] Known limitations
- Web VNC implementation
- Only one Proxmox node is currently supported (no multi-node hosting yet)
- Automatic website-hosting service deployment is not yet available 

## Roadmap (planned features)
1. Multi-node hosting (support multiple Proxmox nodes, allowing you to select which node should be used when deploying new services)
2. Custom CSS support (allowing administrators to customize the apperance of SelfVMHost using custom CSS to their liking)
3. Improved logging + connection to SIEM
4. Improved users + better user management (profile pictures, abilitty to delete user)

## How to install
### Requirements
1. [Node.js](https://nodejs.org) installed on your host/server
2. [Composer](https://getcomposer.org/) installed to install the required dependencies
3. A Cloudflare account with a domain linked to it (Full DNS setup is required)
4. [Proxmox Virtual Enviroment](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) version 9 or later (tested on v9.1.1)
5. SMTP credentials or [Mailtrap](https://mailtrap.io/) account

### Guides on how to install
- You can install the application by following the automated installation process located in /backend/install/.
- Detailed installation instructions along with other useful guides can be [found here](https://github.com/z3rodaycve/selfvmhost/wiki)
