import '@fontsource-variable/archivo/standard.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { session } from './api';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/ui';
import { Bookings, Results } from './pages/Bookings';
import { Calendar } from './pages/Calendar';
import { Coaches } from './pages/Coaches';
import { Content } from './pages/Content';
import { Dashboard } from './pages/Dashboard';
import { ImportMembers } from './pages/ImportMembers';
import { Lists } from './pages/Lists';
import { Login } from './pages/Login';
import { Members } from './pages/Members';
import { News } from './pages/News';
import { Orders } from './pages/Orders';
import { ParentDetail } from './pages/ParentDetail';
import { Parents } from './pages/Parents';
import { Payments } from './pages/Payments';
import { Plans } from './pages/Plans';
import { PlayerDetail } from './pages/PlayerDetail';
import { Players } from './pages/Players';
import { ProgrammeDetail, Programmes } from './pages/Programmes';
import { Reports } from './pages/Reports';
import { SessionPage } from './pages/SessionPage';
import { SessionRequests } from './pages/SessionRequests';
import { WebsiteForms } from './pages/WebsiteForms';
import './styles.css';

function App() {
  const [loggedIn, setLoggedIn] = useState(session.token !== null);

  useEffect(() => {
    const update = () => setLoggedIn(session.token !== null);
    // "storage" fires in other tabs, so logging out in one logs out all of them.
    window.addEventListener('session', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('session', update);
      window.removeEventListener('storage', update);
    };
  }, []);

  if (!loggedIn) return <Login />;

  // Hash addresses (/admin/#/players) work on any web server without extra set-up.
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="sessions/:id" element={<SessionPage />} />
          <Route path="classes" element={<Programmes />} />
          <Route path="classes/:id" element={<ProgrammeDetail />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="results" element={<Results />} />
          <Route path="parents" element={<Parents />} />
          <Route path="parents/:id" element={<ParentDetail />} />
          <Route path="players" element={<Players />} />
          <Route path="players/:id" element={<PlayerDetail />} />
          <Route path="coaches" element={<Coaches />} />
          <Route path="import" element={<ImportMembers />} />
          <Route path="members" element={<Members />} />
          <Route path="payments" element={<Payments />} />
          <Route path="news" element={<News />} />
          <Route path="reports" element={<Reports />} />
          <Route path="forms" element={<WebsiteForms />} />
          <Route path="plans" element={<Plans />} />
          <Route path="orders" element={<Orders />} />
          <Route path="free-sessions" element={<SessionRequests />} />
          <Route path="lists" element={<Lists />} />
          <Route path="content" element={<Content />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider><App /></ToastProvider>
  </StrictMode>,
);
