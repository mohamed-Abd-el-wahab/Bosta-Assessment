const express = require('express');
const borrowerController = require('../controllers/borrowerController');
const { borrowerValidation, idValidation } = require('../middleware/validators');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', borrowerController.getAllBorrowers);
router.get('/:id', idValidation, validate, borrowerController.getBorrowerById);
router.post('/', borrowerValidation, validate, borrowerController.createBorrower);
router.put('/:id', idValidation, borrowerValidation, validate, borrowerController.updateBorrower);
router.delete('/:id', idValidation, validate, borrowerController.deleteBorrower);

module.exports = router;
