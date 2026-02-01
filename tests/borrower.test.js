const request = require('supertest');
const app = require('../src/index');

describe('Borrower API Tests', () => {
  let authToken;
  let borrowerId;

  const testEmail = `test_${Date.now()}@example.com`;

  beforeAll(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        email: testEmail,
        password: 'testpassword123'
      });

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'testpassword123'
      });

    authToken = loginResponse.body.token;
  });

  describe('POST /api/borrowers', () => {
    it('should create a new borrower with valid data', async () => {
      const response = await request(app)
        .post('/api/borrowers')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Borrower',
          email: `borrower_${Date.now()}@example.com`
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');

      borrowerId = response.body.data.id;
    });

    it('should return 400 for invalid email', async () => {
      const response = await request(app)
        .post('/api/borrowers')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test User',
          email: 'invalid-email'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/borrowers', () => {
    it('should get all borrowers with pagination', async () => {
      const response = await request(app)
        .get('/api/borrowers')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('pagination');
    });
  });

  describe('GET /api/borrowers/:id', () => {
    it('should get borrower by ID', async () => {
      const response = await request(app)
        .get(`/api/borrowers/${borrowerId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(borrowerId);
    });
  });
});
