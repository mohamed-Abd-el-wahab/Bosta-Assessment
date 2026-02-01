# Library Management System - Architecture

## Overview

The system is a RESTful API built with Node.js and Express, backed by PostgreSQL. It manages books, borrowers, and borrowing transactions. Authentication uses JWT and most endpoints are protected by a bearer token.

## High-Level Flow

Client -> Express routes -> middleware (auth, validation, rate limiting) -> controllers -> models -> PostgreSQL

## Code Structure

```
src/
  index.js               # app entry
  config/database.js     # pg Pool config
  controllers/           # request handlers
  middleware/            # auth, validation, error handling, rate limits
  models/                # data access (SQL)
  routes/                # route definitions
```

## Key Components

- Routes: map HTTP endpoints to controllers
- Controllers: input handling, orchestration, response formatting
- Models: SQL queries and transactions
- Middleware:
  - auth: JWT verification
  - validate: express-validator error handling
  - rateLimiter: login + export rate limits
  - errorHandler: consistent error responses

## Database Schema

Defined in `database-schema.sql` with tables:

- books (id, title, author, isbn, available_quantity, shelf_location, timestamps)
- borrowers (id, name, email, registered_date, timestamps)
- borrows (id, book_id, borrower_id, checkout_date, due_date, return_date, status)
- users (id, email, password_hash, role)

Indexes are included for common read-heavy queries (search, listing, and joins).

## Reporting and Exports

Analytics are derived from borrows filtered by checkout date. Overdue counts are computed from due_date and return_date. Exports support CSV and XLSX formats.

## Deployment

Docker Compose runs Postgres and the API. The DB schema is mounted into the Postgres init directory and applied on first start.

## API Documentation

Swagger UI is available at `/docs` and the OpenAPI JSON at `/openapi.json` when the server is running.
