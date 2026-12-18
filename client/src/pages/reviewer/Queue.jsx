// FR-010 Reviewer dashboard and queue (owner: Yumna)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { Alert, Badge, Stats, date } from '../../components/ui.jsx';

export const meta = { path: '/reviewer', role: 'reviewer', nav: 'Queue', order: 10 };

export default function ReviewerQueue() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('open');
  useEffect(() => { api('/reviewer/queue').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <p className="muted">Loading…</p>;
  const c = data.counts;
  const open = ['Paid - Awaiting review', 'In review', 'Re-assessment required', 'Approved'];
  const rows = data.applications.filter((a) => (filter === 'open' ? open.includes(a.status) : true));
  return (
    <>
      <div className="page-head">
        <h1>Assessment queue</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="open">Needs action</option>
          <option value="all">All paid applications</option>
        </select>
      </div>
      <Stats items={[
        ['Awaiting review', c['Paid - Awaiting review']], ['In review', c['In review']],
        ['Approved', c.Approved], ['Released', c.Released], ['Re-assessment', c['Re-assessment required']],
      ]} />
      {rows.length === 0 ? <div className="card empty"><p>Nothing to review right now.</p></div> : (
        <table className="table">
          <thead><tr><th>ID</th><th>Customer</th><th>Paid</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>#{a.id}</td><td>{a.profile.fullName}</td><td>{date(a.paidAt)}</td><td><Badge value={a.status} /></td>
                <td className="right"><Link to={`/reviewer/applications/${a.id}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
