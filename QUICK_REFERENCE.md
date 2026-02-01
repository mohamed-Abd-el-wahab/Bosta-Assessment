# Quick Command Reference

## Setup

```bash
npm install
cp .env.example .env
# edit .env as needed
```

## Database

Local Postgres:
```bash
createdb library_db
psql -d library_db -f database-schema.sql
# or
npm run db:schema
```

Docker Postgres (schema auto-applied on first start):
```bash
docker compose up -d postgres
```

## Run API

```bash
npm run dev
# or
npm start
```

## Tests

```bash
npm test
npm run test:api
```

## Common API Calls

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"password123"}'

# Use token
TOKEN="your_token_here"

# List books
curl http://localhost:3000/api/books -H "Authorization: Bearer $TOKEN"
```
