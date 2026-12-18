// FR-015 Business Owner dashboard + FR-020 expired-source flag (owner: Rumaisa)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { Alert, Stats, date } from '../../components/ui.jsx';

export const meta = { path: '/owner', role: 'owner', nav: 'Dashboard', order: 20 };

export default function OwnerDashboard() {
  const [d, setD] = useState(null);
  const [audit, setAudit] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/owner/dashboard').then(setD).catch((e) => setError(e.message));
    api('/owner/audit').then((x) => setAudit(x.audit.slice(0, 10))).catch(() => {});
  }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <p className="muted">Loading…</p>;
  return (
    <>
      <h1>Business overview</h1>
      <Stats items={[['Total applications', d.total], ['Completed (released)', d.completed], ['In process', d.inProcess], ['Awaiting payment', d.awaitingPayment]]} />
      <p className="muted">Active scoring configuration: <b>v{d.activeConfigVersion}</b> · <Link to="/owner/config">Change</Link></p>
      {d.expiredSources.length > 0 && (
        <Alert kind="warn">
          Expired research sources: {d.expiredSources.map((s) => `${s.id} ${s.country} (until ${s.effective_until})`).join(', ')}.
          These countries are excluded from scoring until updated. <Link to="/owner/sources">Update sources</Link>
        </Alert>
      )}
      <section className="card">
        <h2>Recent activity</h2>
        <table className="table compact">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Application</th><th>Detail</th></tr></thead>
          <tbody>
            {audit.map((x, i) => <tr key={i}><td>{date(x.at)}</td><td>{x.user || '-'}</td><td>{x.action}</td><td>{x.application_id ? `#${x.application_id}` : '-'}</td><td className="small">{x.detail}</td></tr>)}
          </tbody>
        </table>
      </section>
    </>
  );
}
