// Routes are collected automatically from src/pages/<role>/*.jsx.
// Each page exports `meta = { path, role, nav, order }`, so team members can add pages
// in their own folder without editing this file (fewer merge conflicts).
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';

const modules = import.meta.glob('./pages/*/*.jsx', { eager: true });
export const PAGES = Object.values(modules)
  .filter((m) => m.meta && m.default)
  .map((m) => ({ ...m.meta, Component: m.default }))
  .sort((a, b) => (a.order || 99) - (b.order || 99));

export const homeFor = (role) => (PAGES.find((p) => p.role === role && p.nav) || {}).path || '/not-ready';

function Guard({ page }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== page.role) return <Navigate to={homeFor(user.role)} replace />; // the server also refuses (NFR-02)
  return <Layout><page.Component /></Layout>;
}

// Shown when a role's pages are not added yet (e.g. before the owner/reviewer pages PR).
function NotReady() {
  const { logout } = useAuth();
  return <div className="center"><p>Pages for this role are not added yet.</p><button onClick={logout}>Log out</button></div>;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/not-ready" element={<NotReady />} />
      {PAGES.map((p) => <Route key={p.path} path={p.path} element={<Guard page={p} />} />)}
      <Route path="*" element={<Navigate to={user ? homeFor(user.role) : '/login'} replace />} />
    </Routes>
  );
}
