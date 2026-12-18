// Small shared UI pieces.
export function Field({ label, error, children, hint }) {
  return (
    <label className={`field${error ? ' has-error' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && !error && <small className="muted">{hint}</small>}
      {error && <small className="error">{error}</small>}
    </label>
  );
}

const TONE = {
  Draft: 'grey', Submitted: 'blue', 'Paid - Awaiting review': 'amber', 'In review': 'amber',
  Approved: 'teal', Released: 'green', 'Re-assessment required': 'red', Cancelled: 'grey',
  Valid: 'green', Invalid: 'red', Unchecked: 'grey',
};
export const Badge = ({ value }) => <span className={`badge ${TONE[value] || 'grey'}`}>{value}</span>;

export const Alert = ({ kind = 'error', children }) => (children ? <div className={`alert ${kind}`}>{children}</div> : null);

export const date = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

export function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(([label, value]) => <div key={label} className="stat"><b>{value}</b><span>{label}</span></div>)}
    </div>
  );
}
