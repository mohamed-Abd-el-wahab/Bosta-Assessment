const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const ExcelJS = require('exceljs');
const { createObjectCsvWriter } = require('csv-writer');
const pool = require('../config/database');

const reportController = {
  getAnalytics: async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      const params = [];
      let whereClause = '';

      if (start_date && end_date) {
        whereClause = 'WHERE checkout_date BETWEEN $1 AND $2';
        params.push(start_date, end_date);
      } else if (start_date) {
        whereClause = 'WHERE checkout_date >= $1';
        params.push(start_date);
      } else if (end_date) {
        whereClause = 'WHERE checkout_date <= $1';
        params.push(end_date);
      }

      const statsQuery = `
        SELECT
          COUNT(*) AS total_borrows,
          COUNT(*) FILTER (
            WHERE return_date IS NULL AND due_date >= CURRENT_DATE
          ) AS currently_borrowed,
          COUNT(*) FILTER (WHERE return_date IS NOT NULL) AS total_returned,
          COUNT(*) FILTER (
            WHERE return_date IS NULL AND due_date < CURRENT_DATE
          ) AS currently_overdue,
          AVG(CASE WHEN return_date IS NOT NULL THEN return_date - checkout_date END) AS avg_duration
        FROM borrows
        ${whereClause}
      `;

      const booksQuery = `
        SELECT bk.id AS book_id, bk.title, COUNT(*) AS borrow_count
        FROM borrows b
        JOIN books bk ON b.book_id = bk.id
        ${whereClause}
        GROUP BY bk.id, bk.title
        ORDER BY borrow_count DESC
        LIMIT 5
      `;

      const borrowersQuery = `
        SELECT br.id AS borrower_id, br.name, COUNT(*) AS borrow_count
        FROM borrows b
        JOIN borrowers br ON b.borrower_id = br.id
        ${whereClause}
        GROUP BY br.id, br.name
        ORDER BY borrow_count DESC
        LIMIT 5
      `;

      const [stats, books, borrowers] = await Promise.all([
        pool.query(statsQuery, params),
        pool.query(booksQuery, params),
        pool.query(borrowersQuery, params)
      ]);

      return res.json({
        success: true,
        data: {
          period: {
            start_date: start_date || 'all',
            end_date: end_date || 'all'
          },
          statistics: {
            total_borrows: parseInt(stats.rows[0].total_borrows, 10),
            currently_borrowed: parseInt(stats.rows[0].currently_borrowed, 10),
            total_returned: parseInt(stats.rows[0].total_returned, 10),
            currently_overdue: parseInt(stats.rows[0].currently_overdue, 10),
            avg_borrow_duration_days: parseFloat(stats.rows[0].avg_duration || 0).toFixed(2)
          },
          most_borrowed_books: books.rows,
          most_active_borrowers: borrowers.rows
        }
      });
    } catch (error) {
      console.error('Error generating analytics:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while generating analytics' }
      });
    }
  },

  exportOverdue: async (req, res) => {
    try {
      const format = (req.query.format || 'csv').toLowerCase();
      const query = `
        SELECT
          b.id,
          bk.title AS book_title,
          bk.author AS book_author,
          bk.isbn,
          br.name AS borrower_name,
          br.email AS borrower_email,
          b.checkout_date,
          b.due_date,
          CURRENT_DATE - b.due_date AS days_overdue
        FROM borrows b
        JOIN books bk ON b.book_id = bk.id
        JOIN borrowers br ON b.borrower_id = br.id
        WHERE b.status IN ('borrowed', 'overdue')
          AND b.due_date < CURRENT_DATE
          AND b.checkout_date >= CURRENT_DATE - INTERVAL '1 month'
        ORDER BY b.due_date
      `;

      const result = await pool.query(query);
      const data = result.rows;

      if (format === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Overdue Borrows');

        worksheet.columns = [
          { header: 'Borrow ID', key: 'id', width: 10 },
          { header: 'Book Title', key: 'book_title', width: 30 },
          { header: 'Author', key: 'book_author', width: 25 },
          { header: 'ISBN', key: 'isbn', width: 15 },
          { header: 'Borrower Name', key: 'borrower_name', width: 25 },
          { header: 'Borrower Email', key: 'borrower_email', width: 30 },
          { header: 'Checkout Date', key: 'checkout_date', width: 15 },
          { header: 'Due Date', key: 'due_date', width: 15 },
          { header: 'Days Overdue', key: 'days_overdue', width: 15 }
        ];

        worksheet.addRows(data);
        worksheet.getRow(1).font = { bold: true };

        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=overdue_borrows_${Date.now()}.xlsx`
        );

        await workbook.xlsx.write(res);
        return res.end();
      }

      const filename = `overdue_borrows_${Date.now()}.csv`;
      const filepath = path.join(os.tmpdir(), filename);

      const csvWriter = createObjectCsvWriter({
        path: filepath,
        header: [
          { id: 'id', title: 'Borrow ID' },
          { id: 'book_title', title: 'Book Title' },
          { id: 'book_author', title: 'Author' },
          { id: 'isbn', title: 'ISBN' },
          { id: 'borrower_name', title: 'Borrower Name' },
          { id: 'borrower_email', title: 'Borrower Email' },
          { id: 'checkout_date', title: 'Checkout Date' },
          { id: 'due_date', title: 'Due Date' },
          { id: 'days_overdue', title: 'Days Overdue' }
        ]
      });

      await csvWriter.writeRecords(data);

      return res.download(filepath, filename, async (err) => {
        if (err) {
          console.error('Error sending file:', err);
        }
        try {
          await fs.unlink(filepath);
        } catch (unlinkErr) {
          console.error('Error deleting temp file:', unlinkErr);
        }
      });
    } catch (error) {
      console.error('Error exporting overdue borrows:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while exporting data' }
      });
    }
  },

  exportBorrows: async (req, res) => {
    try {
      const format = (req.query.format || 'csv').toLowerCase();
      const month = req.query.month;

      const useMonth = month && /^\d{4}-\d{2}$/.test(month)
        ? month
        : new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
          .toISOString()
          .slice(0, 7);

      const query = `
        SELECT
          b.id,
          bk.title AS book_title,
          bk.author AS book_author,
          br.name AS borrower_name,
          br.email AS borrower_email,
          b.checkout_date,
          b.due_date,
          b.return_date,
          b.status
        FROM borrows b
        JOIN books bk ON b.book_id = bk.id
        JOIN borrowers br ON b.borrower_id = br.id
        WHERE TO_CHAR(b.checkout_date, 'YYYY-MM') = $1
        ORDER BY b.checkout_date DESC
      `;

      const result = await pool.query(query, [useMonth]);
      const data = result.rows;

      if (format === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Borrows');

        worksheet.columns = [
          { header: 'Borrow ID', key: 'id', width: 10 },
          { header: 'Book Title', key: 'book_title', width: 30 },
          { header: 'Author', key: 'book_author', width: 25 },
          { header: 'Borrower Name', key: 'borrower_name', width: 25 },
          { header: 'Borrower Email', key: 'borrower_email', width: 30 },
          { header: 'Checkout Date', key: 'checkout_date', width: 15 },
          { header: 'Due Date', key: 'due_date', width: 15 },
          { header: 'Return Date', key: 'return_date', width: 15 },
          { header: 'Status', key: 'status', width: 12 }
        ];

        worksheet.addRows(data);
        worksheet.getRow(1).font = { bold: true };

        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=borrows_${useMonth}.xlsx`
        );

        await workbook.xlsx.write(res);
        return res.end();
      }

      const filename = `borrows_${useMonth}.csv`;
      const filepath = path.join(os.tmpdir(), filename);

      const csvWriter = createObjectCsvWriter({
        path: filepath,
        header: [
          { id: 'id', title: 'Borrow ID' },
          { id: 'book_title', title: 'Book Title' },
          { id: 'book_author', title: 'Author' },
          { id: 'borrower_name', title: 'Borrower Name' },
          { id: 'borrower_email', title: 'Borrower Email' },
          { id: 'checkout_date', title: 'Checkout Date' },
          { id: 'due_date', title: 'Due Date' },
          { id: 'return_date', title: 'Return Date' },
          { id: 'status', title: 'Status' }
        ]
      });

      await csvWriter.writeRecords(data);

      return res.download(filepath, filename, async (err) => {
        if (err) {
          console.error('Error sending file:', err);
        }
        try {
          await fs.unlink(filepath);
        } catch (unlinkErr) {
          console.error('Error deleting temp file:', unlinkErr);
        }
      });
    } catch (error) {
      console.error('Error exporting borrows:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An error occurred while exporting data' }
      });
    }
  }
};

module.exports = reportController;
