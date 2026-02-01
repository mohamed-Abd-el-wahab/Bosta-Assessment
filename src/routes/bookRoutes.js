const express = require('express');
const bookController = require('../controllers/bookController');
const { bookValidation, idValidation } = require('../middleware/validators');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', bookController.getAllBooks);
router.get('/:id', idValidation, validate, bookController.getBookById);
router.post('/', bookValidation, validate, bookController.createBook);
router.put('/:id', idValidation, bookValidation, validate, bookController.updateBook);
router.delete('/:id', idValidation, validate, bookController.deleteBook);

module.exports = router;
