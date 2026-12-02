import RegisterPage from './components/RegisterPage.jsx';
import AdminPage from './components/AdminPage.jsx';

// Tiny router: "/" is the registration page, "/admin" lists the
// saved registrations. No router library needed for two pages.
export default function App() {
  const path = window.location.pathname;
  if (path === '/admin') return <AdminPage />;
  return <RegisterPage />;
}
