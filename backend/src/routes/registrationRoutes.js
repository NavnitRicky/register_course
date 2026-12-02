const express = require('express');
const registrationController = require('../controllers/registrationController');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

router.post('/register', registrationController.register);
// Listing registrations is admin-only: the password gate lives in
// requireAdmin (ADMIN_PASSWORD env var). Registration itself stays public.
router.get('/registrations', requireAdmin, registrationController.list);

module.exports = router;
