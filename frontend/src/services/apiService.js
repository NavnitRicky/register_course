// Same-origin on the deployed site (Vercel serves /api/* from the same
// domain); localhost:5002 while developing locally. Override with
// VITE_API_URL when the backend lives somewhere else.
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5002' : '');

async function apiFetch(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error(
      `Cannot reach the backend at ${API_URL}. Start it first: run "npm run dev:backend", wait for "Server is listening on port 5002", then try again.`
    );
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    if (!res.ok) throw new Error(`Backend error (${res.status}). Is the backend running?`);
  }
  if (!res.ok) throw new Error(data.message || 'Registration failed');
  return data;
}

export async function checkBackendHealth() {
  try {
    const data = await apiFetch(`${API_URL}/api/health`);
    return data.status === 'OK';
  } catch {
    return false;
  }
}

// POST /api/register — the registration form calls this REST endpoint.
export async function registerStudent({ name, email, whatsapp, courseId }) {
  const data = await apiFetch(`${API_URL}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, whatsapp, courseId }),
  });
  return data.registration;
}

// GET /api/registrations — admin page list. Password-protected: the
// backend checks the x-admin-password header (see requireAdmin).
export async function listRegistrations(password) {
  const data = await apiFetch(`${API_URL}/api/registrations`, {
    headers: password ? { 'x-admin-password': password } : {},
  });
  return data.registrations;
}

// Razorpay payments — the ₹29 checkout.
// getPaymentKey returns the publishable Key ID (safe for the browser);
// the Key Secret never leaves the backend.
export async function getPaymentKey() {
  const data = await apiFetch(`${API_URL}/api/payment/key`);
  return data; // { configured, keyId }
}

export async function createPaymentOrder(registrationId) {
  const data = await apiFetch(`${API_URL}/api/payment/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ registrationId }),
  });
  return data; // { orderId, amount, currency }
}

export async function verifyPayment(payload) {
  const data = await apiFetch(`${API_URL}/api/payment/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return data.registration;
}
