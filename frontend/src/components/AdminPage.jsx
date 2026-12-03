import { useEffect, useState } from 'react';
import { listRegistrations } from '../services/apiService.js';

// Admin view at /admin — lists every registration saved through the REST
// API, newest first. Password-protected: the page asks for the admin
// password and the backend checks it (ADMIN_PASSWORD env var) before
// returning any data. The password is kept in sessionStorage, so it is
// forgotten when the tab closes. Registration itself stays public.
const SESSION_KEY = 'adminPassword';

export default function AdminPage() {
  const [registrations, setRegistrations] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');

  async function loadWith(pw) {
    setLoading(true);
    setError('');
    try {
      const data = await listRegistrations(pw);
      setRegistrations(data.registrations || []);
      setStats(data.stats || null);
      sessionStorage.setItem(SESSION_KEY, pw);
      setAuthed(true);
    } catch (err) {
      sessionStorage.removeItem(SESSION_KEY);
      setError(err.message || 'Could not load registrations.');
      setAuthed(false);
    } finally {
      setLoading(false);
    }
  }

  // If this tab already unlocked the admin page, try the saved password.
  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) loadWith(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (!password) {
      setError('Enter the admin password.');
      return;
    }
    loadWith(password);
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setPassword('');
    setRegistrations([]);
    setStats(null);
    setAuthed(false);
    setError('');
  }

  // Short WhatsApp summary for one registration, from its
  // whatsappMessageStatus record (e.g. "✅ Confirmed · ✅ 24h reminder").
  function whatsappSummary(r) {
    if (r.whatsappConsent !== true) return 'Opted out';
    const status = r.whatsappMessageStatus || {};
    const labels = {
      paymentPending: 'Pending msg',
      paymentConfirmed: 'Confirmed',
      paymentFailed: 'Failed notice',
      reminder24h: '24h reminder',
      reminder1h: '1h reminder',
      refund: 'Refund notice',
    };
    const parts = Object.entries(labels)
      .filter(([key]) => status[key])
      .map(([key, label]) => `${status[key].status === 'sent' ? '✅' : '❌'} ${label}`);
    return parts.length ? parts.join(' · ') : '—';
  }

  if (!authed) {
    return (
      <main className="page">
        <div className="card admin">
          <h1>Registrations</h1>
          <p className="admin-sub">
            This page is protected. Enter the admin password to view registrations.
          </p>
          <form onSubmit={handleSubmit}>
            <label>
              Admin password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Admin password"
                autoComplete="current-password"
              />
            </label>
            <button className="register-button" type="submit" disabled={loading}>
              {loading ? 'Checking…' : 'View registrations'}
            </button>
          </form>
          {error && <p className="submit-error">{error}</p>}
          <p>
            <a href="/">← Back to the registration page</a>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="card admin">
        <h1>Registrations</h1>
        <p className="admin-sub">
          {loading ? 'Loading…' : `${registrations.length} registration${registrations.length === 1 ? '' : 's'} saved via the REST API.`}
        </p>
        {stats && (
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-value">{stats.total}</div><div className="stat-label">Total registrations</div></div>
            <div className="stat-card"><div className="stat-value">{stats.pending}</div><div className="stat-label">Pending payments</div></div>
            <div className="stat-card"><div className="stat-value">{stats.paid}</div><div className="stat-label">Successful payments</div></div>
            <div className="stat-card"><div className="stat-value">{stats.failed}</div><div className="stat-label">Failed payments</div></div>
            <div className="stat-card"><div className="stat-value">{stats.whatsappSent}</div><div className="stat-label">WhatsApp messages sent</div></div>
            <div className="stat-card"><div className="stat-value">{stats.whatsappFailed}</div><div className="stat-label">WhatsApp messages failed</div></div>
          </div>
        )}
        {error && <p className="submit-error">{error}</p>}
        {!loading && !error && registrations.length === 0 && (
          <p>No registrations yet. Submit the form on the home page first.</p>
        )}
        {registrations.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Course</th>
                <th>Email</th>
                <th>WhatsApp</th>
                <th>Payment</th>
                <th>WhatsApp msgs</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.courseTitle || r.courseId}</td>
                  <td>{r.email}</td>
                  <td>{r.whatsapp}</td>
                  <td>{r.paymentStatus === 'paid' ? `✅ Paid${r.paymentId ? ` (${r.paymentId})` : ''}` : r.paymentStatus === 'failed' ? '❌ Failed' : r.paymentStatus === 'refunded' ? '↩️ Refunded' : 'Pending'}</td>
                  <td>{whatsappSummary(r)}</td>
                  <td>{new Date(r.createdAt).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>
          <button className="link-button" type="button" onClick={handleLogout}>
            Log out
          </button>{' '}
          · <a href="/">← Back to the registration page</a>
        </p>
      </div>
    </main>
  );
}
