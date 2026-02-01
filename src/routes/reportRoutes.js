const express = require('express');
const reportController = require('../controllers/reportController');
const { exportLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/analytics', reportController.getAnalytics);
router.get('/export/overdue', exportLimiter, reportController.exportOverdue);
router.get('/export/borrows', exportLimiter, reportController.exportBorrows);

module.exports = router;
