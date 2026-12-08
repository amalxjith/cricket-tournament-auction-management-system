import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '@/layouts/AdminLayout';
import ProjectorLayout from '@/layouts/ProjectorLayout';

// Pages
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import PlayersPage from '@/pages/PlayersPage';
import TeamsPage from '@/pages/TeamsPage';
import AuctionPage from '@/pages/AuctionPage';
import AuctionDisplayPage from '@/pages/AuctionDisplayPage';
import AuctionHistoryPage from '@/pages/AuctionHistoryPage';
import SettingsPage from '@/pages/SettingsPage';
import NotFoundPage from '@/pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />

        {/* Projector layout (fullscreen 16:9, no nav) */}
        <Route element={<ProjectorLayout />}>
          <Route path="/auction/display" element={<AuctionDisplayPage />} />
        </Route>

        {/* Admin layout */}
        <Route element={<AdminLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/auction" element={<AuctionPage />} />
          <Route path="/auction/history" element={<AuctionHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
