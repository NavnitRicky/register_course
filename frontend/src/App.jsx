import RegisterPage from './components/RegisterPage.jsx';
import AdminPage from './components/AdminPage.jsx';
import { COURSES } from './data/courses.js';

// Tiny router: "/" is the horror masterclass, "/website" is the AI
// Website Development masterclass, "/admin" lists the saved
// registrations. No router library needed for three pages.
export default function App() {
  const path = window.location.pathname;
  if (path === '/admin') return <AdminPage />;
  if (path === '/website') {
    return <RegisterPage course={COURSES['ai-website-development-masterclass']} />;
  }
  return <RegisterPage course={COURSES['ai-horror-content-masterclass']} />;
}
