// FR-006 Create / edit application (owner: Hamna). Fields and rules: SRS Appendix B.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { Alert, Field } from '../../components/ui.jsx';

export const meta = { path: '/customer/new', role: 'customer', nav: 'New application', order: 2 };

const EDUCATION = ['High school', 'Diploma', 'Bachelor', 'Master', 'PhD'];
const REGIONS = ['No preference', 'Europe', 'North America', 'Oceania'];
const EMPTY = { fullName: '', dob: '', nationality: '', education: '', fieldOfStudy: '', experienceYears: '', ielts: '', budget: '', preferredRegion: 'No preference' };

export function ApplicationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api(`/applications/${id}`).then((d) => {
      const p = d.application.profile;
      setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])));
    }).catch((e) => setError(e.message));
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = id
        ? await api(`/applications/${id}`, { method: 'PUT', body: form })
        : await api('/applications', { method: 'POST', body: form });
      navigate(`/customer/applications/${d.application.id}`);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="card form" onSubmit={save}>
      <h1>{id ? `Edit application #${id}` : 'New application'}</h1>
      <p className="muted">Saved as a Draft. You can upload documents and submit on the next page.</p>
      <Alert>{error}</Alert>
      <div className="grid2">
        <Field label="Full name *"><input value={form.fullName} onChange={set('fullName')} maxLength={100} /></Field>
        <Field label="Date of birth *"><input type="date" value={form.dob} onChange={set('dob')} /></Field>
        <Field label="Nationality *"><input value={form.nationality} onChange={set('nationality')} placeholder="e.g. Pakistan" /></Field>
        <Field label="Highest education *">
          <select value={form.education} onChange={set('education')}>
            <option value="">Choose…</option>{EDUCATION.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Field of study"><input value={form.fieldOfStudy} onChange={set('fieldOfStudy')} /></Field>
        <Field label="Work experience (years) *"><input type="number" min="0" max="50" step="0.5" value={form.experienceYears} onChange={set('experienceYears')} /></Field>
        <Field label="IELTS band *" hint="0 to 9, steps of 0.5"><input type="number" min="0" max="9" step="0.5" value={form.ielts} onChange={set('ielts')} /></Field>
        <Field label="Available budget (USD) *"><input type="number" min="1" value={form.budget} onChange={set('budget')} /></Field>
        <Field label="Preferred region">
          <select value={form.preferredRegion} onChange={set('preferredRegion')}>{REGIONS.map((x) => <option key={x}>{x}</option>)}</select>
        </Field>
      </div>
      <div className="actions">
        <button type="button" onClick={() => navigate(-1)}>Back</button>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save and continue'}</button>
      </div>
    </form>
  );
}

export default ApplicationForm;
