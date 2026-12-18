// FR-020 Permitted research sources (owner: Rumaisa)
import { useEffect, useState } from 'react';
import { api } from '../../api';
import { Alert, Field } from '../../components/ui.jsx';

export const meta = { path: '/owner/sources', role: 'owner', nav: 'Research sources', order: 22 };

const EMPTY = { id: '', country: '', name: '', reference: '', checkedOn: '', effectiveUntil: '' };

export default function ResearchSources() {
  const [sources, setSources] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const load = () => api('/owner/research-sources').then((d) => setSources(d.sources)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const edit = (s) => setForm({ id: s.id, country: s.country, name: s.name, reference: s.reference, checkedOn: s.checked_on, effectiveUntil: s.effective_until });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setError(''); setMessage(''); setErrors({});
    try {
      await api(`/owner/research-sources/${encodeURIComponent(form.id)}`, { method: 'PUT', body: form });
      setMessage(`Source ${form.id} saved`); setForm(EMPTY); load();
    } catch (err) { setErrors(err.errors); setError(err.message); }
  };

  return (
    <>
      <h1>Permitted research sources</h1>
      <p className="muted">Every country rule must come from a permitted source. Countries with an expired source are left out of scoring.</p>
      <Alert>{error}</Alert>
      <Alert kind="ok">{message}</Alert>
      <table className="table">
        <thead><tr><th>ID</th><th>Country</th><th>Source</th><th>Checked on</th><th>Valid until</th><th /></tr></thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.id} className={s.expired ? 'expired' : ''}>
              <td>{s.id}</td><td>{s.country}</td><td>{s.name}<br /><small className="muted">{s.reference}</small></td>
              <td>{s.checked_on}</td><td>{s.effective_until}{s.expired && <small className="error"> expired</small>}</td>
              <td className="right"><button className="link" onClick={() => edit(s)}>Edit</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="card form" onSubmit={save}>
        <h2>{sources.some((s) => s.id === form.id) ? `Edit ${form.id}` : 'Add a source'}</h2>
        <div className="grid2">
          <Field label="Source ID" hint="e.g. S-07" error={errors.id}><input value={form.id} onChange={set('id')} /></Field>
          <Field label="Country" error={errors.country}><input value={form.country} onChange={set('country')} /></Field>
          <Field label="Source name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Link or reference" error={errors.reference}><input value={form.reference} onChange={set('reference')} /></Field>
          <Field label="Checked on" error={errors.checkedOn}><input type="date" value={form.checkedOn} onChange={set('checkedOn')} /></Field>
          <Field label="Effective until" error={errors.effectiveUntil}><input type="date" value={form.effectiveUntil} onChange={set('effectiveUntil')} /></Field>
        </div>
        <div className="actions"><button type="button" onClick={() => setForm(EMPTY)}>Clear</button><button className="primary">Save source</button></div>
      </form>
    </>
  );
}
