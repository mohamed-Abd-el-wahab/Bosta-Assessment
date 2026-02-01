const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const borrowerRoutes = require('./routes/borrowerRoutes');
const borrowRoutes = require('./routes/borrowRoutes');
const reportRoutes = require('./routes/reportRoutes');
const authMiddleware = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');

const app = express();

const openapiPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiDocument = YAML.load(openapiPath);

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(morgan('combined'));

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['*'];

app.use(cors({
  origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
  credentials: true
}));

app.get('/', (req, res) => {
  res.status(200).json({
    name: 'Library Management API',
    version: '1.0.0',
    docs: {
      health: 'GET /health',
      auth: 'POST /api/auth/register, POST /api/auth/login',
      books: 'GET/POST/PUT/DELETE /api/books (auth required)',
      borrowers: 'GET/POST/PUT/DELETE /api/borrowers (auth required)',
      borrows: 'GET/POST /api/borrows (checkout, return) (auth required)',
      reports: 'GET /api/reports/* (auth required)'
    }
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

app.get('/openapi.json', (req, res) => {
  res.json(openapiDocument);
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

app.use('/api/auth', authRoutes);
app.use('/api/books', authMiddleware, bookRoutes);
app.use('/api/borrowers', authMiddleware, borrowerRoutes);
app.use('/api/borrows', authMiddleware, borrowRoutes);
app.use('/api/reports', authMiddleware, reportRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' }
  });
});

app.use(errorHandler);

const port = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
