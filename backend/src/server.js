// Local dev server — loads the Express app and listens on PORT (5002).
// On Vercel this file is not used; api/index.js serves the same app.
const app = require('./app');

const PORT = process.env.PORT || 5002;

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
