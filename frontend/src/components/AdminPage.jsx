import { useEffect, useState } from 'react';
import { listRegistrations } from '../services/apiService.js';

// Simple admin view at /admin — lists every registration saved through
// the REST API, newest first. This is how you verify the form really
// connected to the backend. No login here: it is a local demo page,
// do not publish it as-is on a public site.
export default function AdminPage() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listRegistrations()
      .then(setRegistrations)
      .catch((err) => setError(err.message || 'Could not load registrations.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="page">
      <div className="card admin">
        <h1>Registrations</h1>
        <p className="admin-sub">
          {loading ? 'Loading…' : `${registrations.length} registration${registrations.length === 1 ? '' : 's'} saved via the REST API.`}
        </p>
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
                  <td>{r.paymentStatus === 'paid' ? `✅ Paid${r.paymentId ? ` (${r.paymentId})` : ''}` : 'Pending'}</td>
                  <td>{new Date(r.createdAt).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>
          <a href="/">← Back to the registration page</a>
        </p>
      </div>
    </main>
  );
}
