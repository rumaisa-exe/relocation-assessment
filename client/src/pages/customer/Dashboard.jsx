// FR-005 Customer dashboard (owner: Hamna)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { Alert, Badge, Stats, date } from '../../components/ui.jsx';

export const meta = { path: '/customer', role: 'customer', nav: 'My applications', order: 1 };

export default function CustomerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/applications').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <p className="muted">Loading…</p>;
  const c = data.counts;
  const inProcess = ['Paid - Awaiting review', 'In review', 'Approved', 'Re-assessment required'].reduce((s, k) => s + (c[k] || 0), 0);
  return (
    <>
      <div className="page-head">
        <h1>My applications</h1>
        <Link className="button primary" to="/customer/new">New application</Link>
      </div>
      <Stats items={[['Drafts', c.Draft || 0], ['Awaiting payment', c.Submitted || 0], ['Under review', inProcess], ['Reports ready', c.Released || 0]]} />
      {data.applications.length === 0 ? (
        <div className="card empty">
          <p>You have no applications yet.</p>
          <Link className="button primary" to="/customer/new">Start your first assessment</Link>
        </div>
      ) : (
        <table className="table">
          <thead><tr><th>ID</th><th>Name</th><th>Created</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.applications.map((a) => (
              <tr key={a.id}>
                <td>#{a.id}</td>
                <td>{a.profile.fullName || <span className="muted">Not filled</span>}</td>
                <td>{date(a.createdAt)}</td>
                <td><Badge value={a.status} /></td>
                <td className="right"><Link to={`/customer/applications/${a.id}`}>{a.status === 'Released' ? 'View report' : 'Open'}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
