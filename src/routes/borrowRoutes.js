const express = require('express');
const borrowController = require('../controllers/borrowController');
const { borrowValidation, borrowerIdParam, borrowIdParam } = require('../middleware/validators');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/checkout', borrowValidation, validate, borrowController.checkoutBook);
router.post('/return/:borrow_id', borrowIdParam, validate, borrowController.returnBook);
router.get('/borrower/:borrower_id', borrowerIdParam, validate, borrowController.getBorrowerBooks);
router.get('/overdue', borrowController.getOverdueBooks);

module.exports = router;
