import React from 'react';
import { createRoot } from 'react-dom/client';
import AdminPage from './components/AdminPage.jsx';
import './styles.css';

// Admin entry point — built as its own page (dist/admin.html) so that
// /admin works on static hosting, where there is no SPA fallback.
// The main app (App.jsx) also handles /admin for local dev.
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AdminPage />
  </React.StrictMode>
);
