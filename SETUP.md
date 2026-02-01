# Quick Setup

## 1. Environment

Copy the example file and edit as needed:

```bash
cp .env.example .env
```

If you use local PostgreSQL with the default `postgres` user, set:

- DB_USER=postgres
- DB_PASSWORD=postgres (or your local password)

## 2. Initialize the database

Option A - Docker Compose (recommended):

```bash
docker compose up -d postgres
```

The schema in `database-schema.sql` is applied automatically on first DB start.

Option B - Local PostgreSQL:

```bash
createdb library_db
psql -d library_db -f database-schema.sql
# or
npm run db:schema
```

## 3. Start the API

```bash
npm run dev
```

API base URL: `http://localhost:3000`

## 4. Run tests

```bash
npm test
```

Tests use the same DB (they register a user and call the API).
