const { body, param } = require('express-validator');

const validators = {
  bookValidation: [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ max: 255 }).withMessage('Title must be less than 255 characters'),
    body('author')
      .trim()
      .notEmpty().withMessage('Author is required')
      .isLength({ max: 255 }).withMessage('Author must be less than 255 characters'),
    body('isbn')
      .trim()
      .matches(/^\d{13}$/).withMessage('ISBN must be exactly 13 digits'),
    body('available_quantity')
      .isInt({ min: 0 }).withMessage('Available quantity must be a non-negative integer'),
    body('shelf_location')
      .optional()
      .isLength({ max: 50 }).withMessage('Shelf location must be less than 50 characters')
  ],
  borrowerValidation: [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ max: 255 }).withMessage('Name must be less than 255 characters'),
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail()
  ],
  borrowValidation: [
    body('book_id')
      .isInt({ min: 1 }).withMessage('Valid book ID is required'),
    body('borrower_id')
      .isInt({ min: 1 }).withMessage('Valid borrower ID is required'),
    body('due_date')
      .isISO8601().withMessage('Valid due date is required (YYYY-MM-DD)')
      .custom((value) => {
        const dueDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (dueDate <= today) {
          throw new Error('Due date must be in the future');
        }
        return true;
      })
  ],
  idValidation: [
    param('id').isInt({ min: 1 }).withMessage('Valid ID is required')
  ],
  borrowerIdParam: [
    param('borrower_id').isInt({ min: 1 }).withMessage('Valid borrower ID is required')
  ],
  borrowIdParam: [
    param('borrow_id').isInt({ min: 1 }).withMessage('Valid borrow ID is required')
  ],
  registerValidation: [
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  ],
  loginValidation: [
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required')
  ]
};

module.exports = validators;
