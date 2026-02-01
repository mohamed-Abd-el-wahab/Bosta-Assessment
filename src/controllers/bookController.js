const bookModel = require('../models/bookModel');

const bookController = {
  getAllBooks: async (req, res) => {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
      const search = req.query.search || '';

      const { books, total } = await bookModel.findAll(page, limit, search);

      res.json({
        success: true,
        data: books,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Error fetching books:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An error occurred while fetching books'
        }
      });
    }
  },

  getBookById: async (req, res) => {
    try {
      const book = await bookModel.findById(req.params.id);
      if (!book) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Book not found' }
        });
      }

      return res.json({ success: true, data: book });
    } catch (error) {
      console.error('Error fetching book:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while fetching the book' }
      });
    }
  },

  createBook: async (req, res) => {
    try {
      const book = await bookModel.create(req.body);
      return res.status(201).json({
        success: true,
        data: book,
        message: 'Book created successfully'
      });
    } catch (error) {
      console.error('Error creating book:', error);
      if (error.code === '23505') {
        return res.status(409).json({
          success: false,
          error: { code: 'CONFLICT', message: 'A book with this ISBN already exists' }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while creating the book' }
      });
    }
  },

  updateBook: async (req, res) => {
    try {
      const book = await bookModel.update(req.params.id, req.body);
      if (!book) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Book not found' }
        });
      }

      return res.json({
        success: true,
        data: book,
        message: 'Book updated successfully'
      });
    } catch (error) {
      console.error('Error updating book:', error);
      if (error.code === '23505') {
        return res.status(409).json({
          success: false,
          error: { code: 'CONFLICT', message: 'A book with this ISBN already exists' }
        });
      }
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while updating the book' }
      });
    }
  },

  deleteBook: async (req, res) => {
    try {
      const existing = await bookModel.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Book not found' }
        });
      }

      await bookModel.remove(req.params.id);
      return res.json({ success: true, message: 'Book deleted successfully' });
    } catch (error) {
      console.error('Error deleting book:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while deleting the book' }
      });
    }
  }
};

module.exports = bookController;
