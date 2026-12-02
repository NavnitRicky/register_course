const express = require('express');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.get('/payment/key', paymentController.getKey);
router.post('/payment/order', paymentController.createPaymentOrder);
router.post('/payment/verify', paymentController.verifyPayment);

module.exports = router;
