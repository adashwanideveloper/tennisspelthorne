import '@fontsource-variable/archivo/standard.css';
import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AccessProvider, Only, type Section } from './access';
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
import { Team } from './pages/Team';
import { WebsiteForms } from './pages/WebsiteForms';
import './styles.css';

/** Every page and the section a role needs for it, as in routes/api.php. */
const PAGES: [path: string, section: Section, page: ReactNode][] = [
  ['calendar', 'schedule', <Calendar />],
  ['sessions/:id', 'schedule', <SessionPage />],
  ['classes', 'schedule', <Programmes />],
  ['classes/:id', 'schedule', <ProgrammeDetail />],
  ['bookings', 'bookings', <Bookings />],
  ['results', 'bookings', <Results />],
  ['parents', 'people', <Parents />],
  ['parents/:id', 'people', <ParentDetail />],
  ['players', 'people', <Players />],
  ['players/:id', 'people', <PlayerDetail />],
  ['coaches', 'coaches', <Coaches />],
  ['import', 'import', <ImportMembers />],
  ['members', 'members', <Members />],
  ['payments', 'payments', <Payments />],
  ['plans', 'plans', <Plans />],
  ['orders', 'orders', <Orders />],
  ['free-sessions', 'requests', <SessionRequests />],
  ['news', 'news', <News />],
  ['content', 'content', <Content />],
  ['forms', 'forms', <WebsiteForms />],
  ['reports', 'reports', <Reports />],
  ['lists', 'lists', <Lists />],
];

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
      <AccessProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            {PAGES.map(([path, section, page]) => <Route key={path} path={path} element={<Only section={section}>{page}</Only>} />)}
            <Route path="team" element={<Only full><Team /></Only>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AccessProvider>
    </HashRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider><App /></ToastProvider>
  </StrictMode>,
);
