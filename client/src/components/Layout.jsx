import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { PAGES } from '../App.jsx';

const ROLE_NAME = { customer: 'Customer', reviewer: 'Reviewer', owner: 'Business Owner' };

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = PAGES.filter((p) => p.role === user.role && p.nav);
  return (
    <div className="shell">
      <header className="topbar">
        <strong className="brand">Relocation Assessment</strong>
        <nav>{links.map((p) => <NavLink key={p.path} to={p.path} end>{p.nav}</NavLink>)}</nav>
        <span className="who">{user.name} · {ROLE_NAME[user.role]}</span>
        <button className="link" onClick={async () => { await logout(); navigate('/login'); }}>Log out</button>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
