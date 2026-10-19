import { Routes, Route } from 'react-router-dom';

import LoginPage from './Login.jsx';
import DashboardPage from './Dashboard.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import MachineOverview from './MachineOverview.jsx';
import WebhostOverview from './WebhostOverview.jsx';
import SettingsPage from './Settings.jsx';
import ErrorPage from './ErrorPage.jsx';
import TwoFactorPage from './TwoFactor.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/two_factor" element={<TwoFactorPage />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/vm_overview/:uuid" element={<MachineOverview />} />
      <Route path="/webhost_overview/:uuid" element={<WebhostOverview />} />

      <Route path="*" element={<ErrorPage/>}/>
    </Routes>
  );
}