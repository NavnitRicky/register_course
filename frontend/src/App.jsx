import RegisterPage from './components/RegisterPage.jsx';
import AdminPage from './components/AdminPage.jsx';
import { COURSES } from './data/courses.js';

// Tiny router: "/" (and the old "/website" link) is the AI Website
// Development masterclass, "/admin" lists the saved registrations.
// No router library needed for two pages.
export default function App() {
  const path = window.location.pathname;
  if (path === '/admin') return <AdminPage />;
  return <RegisterPage course={COURSES['ai-website-development-masterclass']} />;
}
