const borrowerModel = require('../models/borrowerModel');

const borrowerController = {
  getAllBorrowers: async (req, res) => {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);

      const { borrowers, total } = await borrowerModel.findAll(page, limit);

      res.json({
        success: true,
        data: borrowers,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Error fetching borrowers:', error);
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while fetching borrowers' }
      });
    }
  },

  getBorrowerById: async (req, res) => {
    try {
      const borrower = await borrowerModel.findById(req.params.id);
      if (!borrower) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Borrower not found' }
        });
      }

      return res.json({ success: true, data: borrower });
    } catch (error) {
      console.error('Error fetching borrower:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while fetching the borrower' }
      });
    }
  },

  createBorrower: async (req, res) => {
    try {
      const borrower = await borrowerModel.create(req.body);
      return res.status(201).json({
        success: true,
        data: borrower,
        message: 'Borrower registered successfully'
      });
    } catch (error) {
      console.error('Error creating borrower:', error);
      if (error.code === '23505') {
        return res.status(409).json({
          success: false,
          error: { code: 'CONFLICT', message: 'A borrower with this email already exists' }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while creating the borrower' }
      });
    }
  },

  updateBorrower: async (req, res) => {
    try {
      const borrower = await borrowerModel.update(req.params.id, req.body);
      if (!borrower) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Borrower not found' }
        });
      }

      return res.json({
        success: true,
        data: borrower,
        message: 'Borrower updated successfully'
      });
    } catch (error) {
      console.error('Error updating borrower:', error);
      if (error.code === '23505') {
        return res.status(409).json({
          success: false,
          error: { code: 'CONFLICT', message: 'A borrower with this email already exists' }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while updating the borrower' }
      });
    }
  },

  deleteBorrower: async (req, res) => {
    try {
      const existing = await borrowerModel.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Borrower not found' }
        });
      }

      await borrowerModel.remove(req.params.id);
      return res.json({ success: true, message: 'Borrower deleted successfully' });
    } catch (error) {
      console.error('Error deleting borrower:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while deleting the borrower' }
      });
    }
  }
};

module.exports = borrowerController;
