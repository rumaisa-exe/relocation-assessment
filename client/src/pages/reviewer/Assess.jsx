// FR-011 assess, FR-014 score + top 3, FR-012 release, FR-017 re-assessment (owner: Yumna)
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, openDocument } from '../../api';
import { Alert, Badge, date } from '../../components/ui.jsx';

export const meta = { path: '/reviewer/applications/:id', role: 'reviewer' };

const LABELS = {
  fullName: 'Full name', dob: 'Date of birth', nationality: 'Nationality', education: 'Highest education',
  fieldOfStudy: 'Field of study', experienceYears: 'Experience (years)', ielts: 'IELTS band',
  budget: 'Budget (USD)', preferredRegion: 'Preferred region',
};

export default function Assess() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [checks, setChecks] = useState({});
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/reviewer/applications/${id}`).then((data) => {
    setD(data);
    setChecks(Object.fromEntries(data.documents.map((doc) => [doc.id, { checkStatus: doc.checkStatus, reason: doc.reason || '' }])));
    if (data.assessment?.comments) setComments(data.assessment.comments);
  }).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    setBusy(true); setError(''); setMessage('');
    try { await fn(); setMessage(ok); await load(); } catch (err) { setError(err.message); await load(); } finally { setBusy(false); }
  };

  if (!d) return error ? <Alert>{error}</Alert> : <p className="muted">Loading…</p>;
  const a = d.application;
  const s = d.assessment;
  const canStart = ['Paid - Awaiting review', 'Re-assessment required'].includes(a.status);
  const inReview = a.status === 'In review';
  const saveChecks = () => api(`/reviewer/applications/${id}/validate-documents`, {
    method: 'POST',
    body: { documents: Object.entries(checks).filter(([, v]) => v.checkStatus !== 'Unchecked').map(([docId, v]) => ({ id: docId, ...v })) },
  });

  return (
    <>
      <div className="page-head">
        <h1>Application #{a.id} <Badge value={a.status} /></h1>
        <Link to="/reviewer">Back to queue</Link>
      </div>
      <Alert>{error}</Alert>
      <Alert kind="ok">{message}</Alert>
      {a.status === 'Re-assessment required' && <Alert kind="warn">The customer changed documents after approval. The old approval is no longer valid (report version {a.reportVersion}).</Alert>}
      {canStart && <button className="primary" disabled={busy} onClick={() => run(() => api(`/reviewer/applications/${id}/assessment`, { method: 'POST' }), 'Score calculated')}>Start review and calculate score</button>}

      <div className="grid2 top">
        <section className="card">
          <h2>Profile</h2>
          <dl className="facts">
            {Object.entries(LABELS).map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{a.profile[k] ?? '-'}</dd></div>)}
          </dl>
        </section>
        <section className="card">
          <h2>Documents</h2>
          <table className="table compact">
            <tbody>
              {d.documents.map((doc) => (
                <tr key={doc.id}>
                  <td><button className="link" onClick={() => openDocument(a.id, doc.id).catch((e) => setError(e.message))}>{doc.type}</button><br /><small className="muted">{doc.name}</small></td>
                  <td>
                    {inReview ? (
                      <>
                        <select value={checks[doc.id]?.checkStatus} onChange={(e) => setChecks({ ...checks, [doc.id]: { ...checks[doc.id], checkStatus: e.target.value } })}>
                          <option>Unchecked</option><option>Valid</option><option>Invalid</option>
                        </select>
                        {checks[doc.id]?.checkStatus === 'Invalid' && (
                          <input placeholder="Reason" value={checks[doc.id].reason} onChange={(e) => setChecks({ ...checks, [doc.id]: { ...checks[doc.id], reason: e.target.value } })} />
                        )}
                      </>
                    ) : <><Badge value={doc.checkStatus} /> {doc.reason && <small className="muted">{doc.reason}</small>}</>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {inReview && <button disabled={busy} onClick={() => run(saveChecks, 'Document checks saved')}>Save document checks</button>}
        </section>
      </div>

      {s && (
        <section className="card">
          <h2>Score (version {s.version}, configuration v{s.configVersion})</h2>
          <table className="table compact">
            <thead><tr><th>Country</th><th>Score</th><th>Result</th><th>Research source</th></tr></thead>
            <tbody>
              {[...s.result.countries].sort((x, y) => (y.score ?? -1) - (x.score ?? -1)).map((c) => (
                <tr key={c.country} className={s.result.top3.some((t) => t.country === c.country) ? 'highlight' : ''}>
                  <td>{c.country}</td>
                  <td>{c.score ?? '-'}</td>
                  <td>{c.eligible ? 'Eligible' : <span className="error">{c.reasons.join(', ')}</span>}</td>
                  <td className="small">{c.source ? `${c.source.id} · until ${c.source.effectiveUntil}` : 'Missing'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Top 3: <b>{s.result.top3.map((t) => `${t.rank}. ${t.country} (${t.score})`).join('  ') || 'none'}</b></p>
          {s.result.note && <p className="muted">{s.result.note}</p>}
          {inReview && (
            <>
              <label className="field"><span>Comments for the customer</span><textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} /></label>
              <button className="primary" disabled={busy} onClick={() => run(() => api(`/reviewer/applications/${id}/approve`, { method: 'POST', body: { comments } }), `Version ${a.reportVersion} approved`)}>Approve report</button>
            </>
          )}
          {a.status === 'Approved' && <button className="primary" disabled={busy} onClick={() => run(() => api(`/reviewer/applications/${id}/release`, { method: 'POST' }), 'Report released to the customer')}>Release report v{a.reportVersion}</button>}
          {a.status === 'Released' && <p className="ok-text">Released {date(s.releasedAt)}</p>}
        </section>
      )}

      <section className="card">
        <h2>History</h2>
        <ul className="history">{d.audit.map((h, i) => <li key={i}><span className="muted">{new Date(h.at).toLocaleString()}</span> {h.action} {h.detail && `– ${h.detail}`}</li>)}</ul>
      </section>
    </>
  );
}
