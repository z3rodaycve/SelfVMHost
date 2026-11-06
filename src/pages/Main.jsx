import { Routes, Route } from 'react-router-dom';

import LoginPage from './Login.jsx';

// Admin
import AdminDashboard from './AdminDashboard.jsx';

// User
import DashboardPage from './Dashboard.jsx';
import MachineOverview from './MachineOverview.jsx';
import WebhostOverview from './WebhostOverview.jsx';
import SettingsPage from './Settings.jsx';

// Misc
import ErrorPage from './ErrorPage.jsx';
import TwoFactorPage from './TwoFactor.jsx';
import UptimePage from './Uptime.jsx';

// Tickets
import TicketsPage from './Tickets.jsx';
import NewTicketPage from './Tickets/NewTicket.jsx';
import TicketOverviewPage from './Tickets/TicketOverview.jsx';
import AdminTicketPage from './Tickets/AdminTicket.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/two_factor" element={<TwoFactorPage />} />
      <Route path="/uptime" element={<UptimePage/>}/>

      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/vm_overview/:uuid" element={<MachineOverview />} />
      <Route path="/webhost_overview/:uuid" element={<WebhostOverview />} />
      
      <Route path="/tickets" element={<TicketsPage/>}/>
      <Route path="/new_ticket" element={<NewTicketPage/>}/>
      <Route path="/ticket/:uid" element={<TicketOverviewPage/>}/>
      <Route path="/all_tickets" element={<AdminTicketPage/>}/>

      <Route path="*" element={<ErrorPage/>}/>
    </Routes>
  );
}