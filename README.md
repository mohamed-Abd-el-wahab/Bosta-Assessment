# Library Management System API

RESTful API for managing books, borrowers, and borrowing transactions.

## Features

Core:
- Book management: add, update, delete, list, search
- Borrower management: register, update, delete, list
- Borrowing process: checkout, return, list current borrows, overdue list
- Input validation and structured error responses

Bonus:
- Analytics and reporting
- CSV/XLSX export
- JWT authentication
- Rate limiting on login and export endpoints
- Docker Compose setup
- Basic tests (borrower module)

## Tech Stack

- Node.js 18+
- Express 5
- PostgreSQL 15+
- JWT (jsonwebtoken)
- Validation: express-validator
- Exports: csv-writer, exceljs

## Quick Start (Local)

```bash
npm install
cp .env.example .env
# edit .env as needed

# Create DB and apply schema
createdb library_db
psql -d library_db -f database-schema.sql
# or
npm run db:schema

npm run dev
```

API base URL: `http://localhost:3000`

## Quick Start (Docker)

```bash
docker compose up -d --build
# or
# docker-compose up -d --build
```

- API: `http://localhost:3000`
- Postgres: `localhost:5432` (user: `library_user`, password: `library_password`, db: `library_db`)

The schema is applied automatically on first DB start.

## API Docs

- Swagger UI: `http://localhost:3000/docs`
- OpenAPI JSON: `http://localhost:3000/openapi.json`

Authentication:
- Register: `POST /api/auth/register`
- Login: `POST /api/auth/login`
- All other `/api/*` endpoints require `Authorization: Bearer <token>`.

## Reports

- Analytics: `GET /api/reports/analytics?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`
- Export overdue (last month): `GET /api/reports/export/overdue?format=csv|xlsx`
- Export borrows by month: `GET /api/reports/export/borrows?month=YYYY-MM&format=csv|xlsx`

## Scripts

- `npm run dev` - start with nodemon
- `npm start` - start production server
- `npm run db:schema` - create DB (if missing) and apply schema
- `npm test` - run Jest tests
- `npm run test:api` - run manual API test script

## Environment Variables

See `.env.example` for the full list. Minimum required:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=library_db
DB_USER=library_user
DB_PASSWORD=library_password
JWT_SECRET=change_this
```

## Database Schema

The schema is defined in `database-schema.sql`.

## Testing

`npm test` runs the Jest suite. Tests use the same DB configured in `.env` and create data via the API.

## Notes

- Rate limiting is applied to `POST /api/auth/login` and `GET /api/reports/export/*`.
- Overdue analytics are computed from `due_date` and `return_date` to avoid relying on background jobs.
