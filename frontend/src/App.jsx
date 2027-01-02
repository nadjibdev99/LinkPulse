import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CreateLinkModal } from './components/CreateLinkModal';
import { DeleteLinkModal } from './components/DeleteLinkModal';
import { EditLinkModal } from './components/EditLinkModal';
import { QrCodeModal } from './components/QrCodeModal';
import { Toast } from './components/Toast';
import { LinksProvider, useLinks } from './context/LinksContext';
import { DashboardPage } from './pages/DashboardPage';
import { ErrorPage } from './pages/ErrorPage';
import { ExpiredLinkPage } from './pages/ExpiredLinkPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { LandingPage } from './pages/LandingPage';
import { LinkStatsPage } from './pages/LinkStatsPage';
import { LoginPage } from './pages/LoginPage';
import { MyLinksPage } from './pages/MyLinksPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { SessionExpiredPage } from './pages/SessionExpiredPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminLinksPage } from './pages/AdminLinksPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { DisabledLinkPage } from './pages/DisabledLinkPage';

function GlobalOverlays() {
  const { toast } = useLinks();
  return (
    <>
      <CreateLinkModal />
      <EditLinkModal />
      <DeleteLinkModal />
      <QrCodeModal />
      <Toast visible={toast.visible} message={toast.message} />
    </>
  );
}

export default function App() {
  return (
    <LinksProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/links" element={<MyLinksPage />} />
          <Route path="/links/:id" element={<LinkStatsPage />} />
          <Route path="/session-expired" element={<SessionExpiredPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="/410" element={<ExpiredLinkPage />} />
          <Route path="/disabled" element={<DisabledLinkPage />} />
          <Route path="/unavailable" element={<DisabledLinkPage />} />
          <Route path="/error" element={<ErrorPage />} />
          <Route path="/admin" element={<AdminOverviewPage />} />
          <Route path="/admin/links" element={<AdminLinksPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <GlobalOverlays />
      </BrowserRouter>
    </LinksProvider>
  );
}
