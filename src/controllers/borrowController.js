const borrowModel = require('../models/borrowModel');

const borrowController = {
  checkoutBook: async (req, res) => {
    try {
      const borrow = await borrowModel.checkout(req.body);
      return res.status(201).json({
        success: true,
        data: borrow,
        message: 'Book checked out successfully'
      });
    } catch (error) {
      console.error('Error checking out book:', error);
      if (error.status) {
        return res.status(error.status).json({
          success: false,
          error: { code: error.code || 'ERROR', message: error.message }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while checking out the book' }
      });
    }
  },

  returnBook: async (req, res) => {
    try {
      const borrow = await borrowModel.return(req.params.borrow_id);
      return res.json({
        success: true,
        data: borrow,
        message: 'Book returned successfully'
      });
    } catch (error) {
      console.error('Error returning book:', error);
      if (error.status) {
        return res.status(error.status).json({
          success: false,
          error: { code: error.code || 'ERROR', message: error.message }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while returning the book' }
      });
    }
  },

  getBorrowerBooks: async (req, res) => {
    try {
      const borrows = await borrowModel.findByBorrower(req.params.borrower_id);
      return res.json({ success: true, data: borrows });
    } catch (error) {
      console.error('Error fetching borrower books:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while fetching borrower books' }
      });
    }
  },

  getOverdueBooks: async (req, res) => {
    try {
      const borrows = await borrowModel.findOverdue();
      return res.json({ success: true, data: borrows });
    } catch (error) {
      console.error('Error fetching overdue books:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while fetching overdue books' }
      });
    }
  }
};

module.exports = borrowController;
