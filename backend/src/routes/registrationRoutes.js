const express = require('express');
const registrationController = require('../controllers/registrationController');

const router = express.Router();

router.post('/register', registrationController.register);
router.get('/registrations', registrationController.list);

module.exports = router;
