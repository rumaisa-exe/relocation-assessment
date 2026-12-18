// FR-007 upload, FR-006 submit, FR-008 mock pay, FR-019 cancel, FR-009 report (owner: Hamna)
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, openDocument } from '../../api';
import { Alert, Badge, date } from '../../components/ui.jsx';

export const meta = { path: '/customer/applications/:id', role: 'customer' };

const DOC_TYPES = ['Passport', 'Degree', 'Experience letter', 'Language result', 'Other'];
const FIELD_NAMES = {
  fullName: 'Full name', dob: 'Date of birth', nationality: 'Nationality', education: 'Highest education',
  fieldOfStudy: 'Field of study', experienceYears: 'Work experience (years)', ielts: 'IELTS band',
  budget: 'Budget (USD)', preferredRegion: 'Preferred region',
};

export default function ApplicationDetail() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [docType, setDocType] = useState('Passport');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/applications/${id}`).then(setD).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, okMessage) => {
    setBusy(true); setError(''); setMessage(''); setFieldErrors({});
    try { await fn(); setMessage(okMessage); await load(); } catch (err) { setError(err.message); setFieldErrors(err.errors || {}); } finally { setBusy(false); }
  };

  const upload = (e) => {
    e.preventDefault();
    if (!file) { setError('Choose a file'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('File is larger than 5 MB'); return; }
    const form = new FormData();
    form.append('docType', docType);
    form.append('file', file);
    run(async () => { await api(`/applications/${id}/documents`, { method: 'POST', form }); setFile(null); e.target.reset(); }, 'Document uploaded');
  };

  if (!d) return error ? <Alert>{error}</Alert> : <p className="muted">Loading…</p>;
  const a = d.application;
  const isDraft = a.status === 'Draft';
  const canUpload = a.status !== 'Cancelled';
  const afterApproval = a.status === 'Approved' || a.status === 'Released';

  return (
    <>
      <div className="page-head">
        <h1>Application #{a.id} <Badge value={a.status} /></h1>
        <Link to="/customer">Back to my applications</Link>
      </div>
      <Alert>{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      {d.report && <Report report={d.report} />}
      {!d.report && ['Paid - Awaiting review', 'In review', 'Approved', 'Re-assessment required'].includes(a.status) && (
        <div className="card info">
          <h2>{d.reportMessage}</h2>
          <p className="muted">A reviewer is checking your application. Your report appears here after it is approved and released.</p>
        </div>
      )}

      <div className="grid2 top">
        <section className="card">
          <div className="section-head">
            <h2>Profile</h2>
            {isDraft && <Link to={`/customer/applications/${a.id}/edit`}>Edit</Link>}
          </div>
          <dl className="facts">
            {Object.entries(FIELD_NAMES).map(([k, label]) => (
              <div key={k} className={fieldErrors[k] ? 'has-error' : ''}>
                <dt>{label}</dt>
                <dd>{a.profile[k] ?? <span className="muted">-</span>}{fieldErrors[k] && <small className="error">{fieldErrors[k]}</small>}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="card">
          <h2>Documents</h2>
          {d.documents.length === 0 ? <p className="muted">No documents yet. Passport and degree are required.</p> : (
            <ul className="docs">
              {d.documents.map((doc) => (
                <li key={doc.id}>
                  <button className="link" onClick={() => openDocument(a.id, doc.id).catch((e2) => setError(e2.message))}>{doc.name}</button>
                  <span className="muted"> · {doc.type} · {Math.ceil(doc.size / 1024)} KB</span>
                </li>
              ))}
            </ul>
          )}
          {fieldErrors.documents && <p className="error">{fieldErrors.documents}</p>}
          {canUpload && (
            <form className="upload" onSubmit={upload}>
              <select value={docType} onChange={(e) => setDocType(e.target.value)}>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0] || null)} />
              <button disabled={busy}>Upload</button>
              <small className="muted">PDF, JPG or PNG, max 5 MB. Uploading the same type again replaces the old file.</small>
              {afterApproval && <small className="warn">Uploading now cancels the current approval and your report will be re-assessed.</small>}
            </form>
          )}
        </section>
      </div>

      <div className="actions">
        {isDraft && <button className="primary" disabled={busy} onClick={() => run(() => api(`/applications/${a.id}/submit`, { method: 'POST' }), 'Application submitted')}>Submit application</button>}
        {a.status === 'Submitted' && (
          <button className="primary" disabled={busy} onClick={() => run(() => api(`/applications/${a.id}/payment`, { method: 'POST' }), 'Payment received (simulated)')}>
            Pay USD {d.feeUsd} (simulated)
          </button>
        )}
        {['Draft', 'Submitted'].includes(a.status) && (
          <button className="danger" disabled={busy} onClick={() => window.confirm('Cancel this application?') && run(() => api(`/applications/${a.id}/cancel`, { method: 'POST' }), 'Application cancelled')}>Cancel application</button>
        )}
      </div>
      <p className="muted small">Created {date(a.createdAt)}{a.submittedAt && ` · Submitted ${date(a.submittedAt)}`}{a.paidAt && ` · Paid ${date(a.paidAt)}`}</p>
    </>
  );
}

function Report({ report }) {
  return (
    <section className="card report">
      <h2>Your relocation report</h2>
      <p>Best score: <b>{report.overallScore}</b> / 100 · Report version {report.version} · Released {date(report.releasedAt)}</p>
      {report.top3.length === 0 && <p>{report.note}</p>}
      <ol className="top3">
        {report.top3.map((t) => (
          <li key={t.country}><span className="rank">{t.rank}</span><b>{t.country}</b><span className="score">{t.score}</span></li>
        ))}
      </ol>
      {report.note && report.top3.length > 0 && <p className="muted">{report.note}</p>}
      {report.comments && <blockquote>{report.comments}<cite>Reviewer</cite></blockquote>}
      <p className="muted small">
        Based on scoring configuration v{report.configVersion}. Sources: {report.sources.map((s) => `${s.id} ${s.name} (valid until ${s.effectiveUntil})`).join('; ')}.
        This is an assessment, not legal advice or a visa decision.
      </p>
    </section>
  );
}
