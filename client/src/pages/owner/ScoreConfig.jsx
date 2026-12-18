// FR-013 Score configuration (owner: Rumaisa)
import { useEffect, useState } from 'react';
import { api } from '../../api';
import { Alert, date } from '../../components/ui.jsx';

export const meta = { path: '/owner/config', role: 'owner', nav: 'Score configuration', order: 21 };

const WEIGHTS = [['education', 'Education'], ['experience', 'Work experience'], ['language', 'Language (IELTS)'], ['age', 'Age'], ['budget', 'Budget']];
const NEW_COUNTRY = { name: '', region: '', minEducation: 'Bachelor', minIelts: 6, minExperience: 1, minBudget: 10000, sourceId: '' };

export default function ScoreConfig() {
  const [data, setData] = useState(null);
  const [weights, setWeights] = useState({});
  const [countries, setCountries] = useState([]);
  const [sources, setSources] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = () => api('/owner/score-config').then((d) => { setData(d); setWeights(d.active.weights); setCountries(d.active.countries); });
  useEffect(() => {
    load().catch((e) => setError(e.message));
    api('/owner/research-sources').then((d) => setSources(d.sources)).catch(() => {});
  }, []);
  if (!data) return error ? <Alert>{error}</Alert> : <p className="muted">Loading…</p>;

  const total = WEIGHTS.reduce((s, [k]) => s + (Number(weights[k]) || 0), 0);
  const setCountry = (i, k, v) => setCountries(countries.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const save = async () => {
    setError(''); setMessage('');
    try {
      const body = {
        weights: Object.fromEntries(WEIGHTS.map(([k]) => [k, Number(weights[k])])),
        countries: countries.map((c) => ({ ...c, minIelts: Number(c.minIelts), minExperience: Number(c.minExperience), minBudget: Number(c.minBudget) })),
      };
      const d = await api('/owner/score-config', { method: 'PUT', body });
      setMessage(`Saved. Configuration v${d.version} is now active.`);
      await load();
    } catch (err) { setError(err.message); }
  };

  return (
    <>
      <h1>Score configuration <small className="muted">active v{data.active.version}</small></h1>
      <Alert>{error}</Alert>
      <Alert kind="ok">{message}</Alert>
      <section className="card">
        <h2>Factor weights</h2>
        <div className="weights">
          {WEIGHTS.map(([k, label]) => (
            <label key={k} className="field"><span>{label} %</span><input type="number" min="0" max="100" value={weights[k] ?? ''} onChange={(e) => setWeights({ ...weights, [k]: e.target.value })} /></label>
          ))}
        </div>
        <p className={total === 100 ? 'ok-text' : 'error'}>Total: {total}% {total !== 100 && '(must be 100%)'}</p>
      </section>
      <section className="card">
        <h2>Countries and minimum requirements</h2>
        <table className="table compact edit">
          <thead><tr><th>Country</th><th>Region</th><th>Min education</th><th>Min IELTS</th><th>Min exp. (yrs)</th><th>Min budget USD</th><th>Research source *</th><th /></tr></thead>
          <tbody>
            {countries.map((c, i) => (
              <tr key={i}>
                <td><input value={c.name} onChange={(e) => setCountry(i, 'name', e.target.value)} /></td>
                <td><input value={c.region} onChange={(e) => setCountry(i, 'region', e.target.value)} /></td>
                <td><select value={c.minEducation} onChange={(e) => setCountry(i, 'minEducation', e.target.value)}>{data.educationLevels.map((x) => <option key={x}>{x}</option>)}</select></td>
                <td><input type="number" step="0.5" value={c.minIelts} onChange={(e) => setCountry(i, 'minIelts', e.target.value)} /></td>
                <td><input type="number" value={c.minExperience} onChange={(e) => setCountry(i, 'minExperience', e.target.value)} /></td>
                <td><input type="number" value={c.minBudget} onChange={(e) => setCountry(i, 'minBudget', e.target.value)} /></td>
                <td>
                  <select value={c.sourceId} onChange={(e) => setCountry(i, 'sourceId', e.target.value)}>
                    <option value="">None</option>
                    {sources.map((s) => <option key={s.id} value={s.id}>{s.id} {s.country}{s.expired ? ' (expired)' : ''}</option>)}
                  </select>
                </td>
                <td><button className="link" onClick={() => setCountries(countries.filter((_, j) => j !== i))}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={() => setCountries([...countries, NEW_COUNTRY])}>Add country</button>
      </section>
      <div className="actions"><button className="primary" onClick={save}>Save as new version</button></div>
      <section className="card">
        <h2>History</h2>
        <ul className="history">{data.history.map((h) => <li key={h.version}>v{h.version} {h.active ? '(active)' : ''} · {date(h.created_at)} · {h.created_by || 'seed data'}</li>)}</ul>
      </section>
    </>
  );
}
