/**
 * Manual API test - hits all endpoints with a real token.
 * Run: node scripts/test-api.js
 * Requires: API running on http://localhost:3000
 * Optional env:
 *   TEST_EMAIL, TEST_PASSWORD
 */
const http = require('http');

const BASE = 'http://localhost:3000';
const TEST_EMAIL = process.env.TEST_EMAIL || 'admin@test.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'password123';
let token = '';
let createdBookId = null;
let createdBorrowerId = null;
let createdBorrowId = null;

function request(method, path, body = null, useAuth = true) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE);
    const opts = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname + url.search,
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (useAuth && token) opts.headers['Authorization'] = 'Bearer ' + token;
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (ch) => (data += ch));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function test(name, fn) {
  try {
    const result = await fn();
    const ok = result.status >= 200 && result.status < 300;
    const details = ok ? '' : JSON.stringify(result.body?.error || result.body);
    console.log(ok ? '[PASS]' : '[FAIL]', name, result.status, details);
    return ok;
  } catch (e) {
    console.log('[FAIL]', name, e.message);
    return false;
  }
}

async function ensureLogin() {
  const loginPayload = { email: TEST_EMAIL, password: TEST_PASSWORD };
  const loginAttempt = await request('POST', '/api/auth/login', loginPayload, false);
  if (loginAttempt.status !== 200) {
    const registerAttempt = await request('POST', '/api/auth/register', loginPayload, false);
    if (![201, 409].includes(registerAttempt.status)) {
      console.log('Register failed - cannot continue.', registerAttempt.status, registerAttempt.body);
      process.exit(1);
    }
  }

  const loginRes = await request('POST', '/api/auth/login', loginPayload, false);
  if (loginRes.body?.token) {
    token = loginRes.body.token;
  } else {
    console.log('No token in login response. Check TEST_EMAIL/TEST_PASSWORD.');
    process.exit(1);
  }
}

async function run() {
  console.log('\n=== Library API - Full test ===\n');

  await ensureLogin();

  // Health & root
  await test('GET /', () => request('GET', '/', null, false));
  await test('GET /health', () => request('GET', '/health', null, false));

  // Books
  await test('GET /api/books', () => request('GET', '/api/books'));
  const createBook = await request('POST', '/api/books', {
    title: 'API Test Book',
    author: 'Test Author',
    isbn: '9990001112223',
    available_quantity: 5,
    shelf_location: 'Z-99'
  });
  if (createBook.status === 201 && createBook.body?.data?.id) {
    createdBookId = createBook.body.data.id;
    console.log('[PASS] POST /api/books (id=' + createdBookId + ')');
  } else {
    console.log('[FAIL] POST /api/books', createBook.status, createBook.body);
  }
  if (createdBookId) {
    await test('GET /api/books/:id', () => request('GET', '/api/books/' + createdBookId));
    await test('PUT /api/books/:id', () =>
      request('PUT', '/api/books/' + createdBookId, {
        title: 'API Test Book Updated',
        author: 'Test Author',
        isbn: '9990001112223',
        available_quantity: 4,
        shelf_location: 'Z-99'
      })
    );
  }

  // Borrowers
  await test('GET /api/borrowers', () => request('GET', '/api/borrowers'));
  const createBorrower = await request('POST', '/api/borrowers', {
    name: 'API Test Borrower',
    email: 'apitest' + Date.now() + '@example.com'
  });
  if (createBorrower.status === 201 && createBorrower.body?.data?.id) {
    createdBorrowerId = createBorrower.body.data.id;
    console.log('[PASS] POST /api/borrowers (id=' + createdBorrowerId + ')');
  } else {
    console.log('[FAIL] POST /api/borrowers', createBorrower.status, createBorrower.body);
  }
  if (createdBorrowerId) {
    await test('GET /api/borrowers/:id', () => request('GET', '/api/borrowers/' + createdBorrowerId));
  }

  // Borrows - use existing book 1 and borrower 1 if we don't have created ones
  const bookId = createdBookId || 1;
  const borrowerId = createdBorrowerId || 1;
  const checkout = await request('POST', '/api/borrows/checkout', {
    book_id: bookId,
    borrower_id: borrowerId,
    due_date: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10)
  });
  if (checkout.status === 201 && checkout.body?.data?.id) {
    createdBorrowId = checkout.body.data.id;
    console.log('[PASS] POST /api/borrows/checkout (id=' + createdBorrowId + ')');
  } else {
    console.log('[FAIL] POST /api/borrows/checkout', checkout.status, checkout.body?.error || checkout.body);
  }

  await test('GET /api/borrows/borrower/:id', () =>
    request('GET', '/api/borrows/borrower/' + borrowerId)
  );
  await test('GET /api/borrows/overdue', () => request('GET', '/api/borrows/overdue'));

  if (createdBorrowId) {
    await test('POST /api/borrows/return/:id', () =>
      request('POST', '/api/borrows/return/' + createdBorrowId)
    );
  }

  // Reports
  await test('GET /api/reports/analytics', () => request('GET', '/api/reports/analytics'));
  await test('GET /api/reports/export/overdue', () =>
    request('GET', '/api/reports/export/overdue?format=csv')
  );
  await test('GET /api/reports/export/borrows', () =>
    request('GET', '/api/reports/export/borrows?format=csv')
  );

  // Cleanup - delete created book and borrower
  if (createdBookId) {
    await test('DELETE /api/books/:id', () => request('DELETE', '/api/books/' + createdBookId));
  }
  if (createdBorrowerId) {
    await test('DELETE /api/borrowers/:id', () =>
      request('DELETE', '/api/borrowers/' + createdBorrowerId)
    );
  }

  console.log('\n=== API test run finished ===\n');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
