# Docker - Library Management API

The application is dockerized with Docker Compose: PostgreSQL + Node.js API.

## Prerequisites

- Docker
- Docker Compose (or `docker compose` v2)

## Quick start

```bash
# Build and start all services (Postgres + API)
docker compose up -d --build

# Or with legacy CLI:
# docker-compose up -d --build
```

- API: http://localhost:3000
- PostgreSQL: localhost:5432 (user: library_user, password: library_password, db: library_db)

The database schema (`database-schema.sql`) is applied automatically when Postgres starts for the first time.

## Commands

| Command | Description |
|--------|-------------|
| `docker compose up -d --build` | Build images and start containers in background |
| `docker compose up --build` | Build and start, logs in foreground |
| `docker compose down` | Stop and remove containers |
| `docker compose down -v` | Stop and remove containers and volumes (deletes DB data) |
| `docker compose logs -f api` | Follow API logs |
| `docker compose ps` | List running services |

## Services

| Service | Image / Build | Port | Description |
|---------|---------------|------|-------------|
| postgres | postgres:15-alpine | 5432 | PostgreSQL 15; init runs `database-schema.sql` |
| api | Dockerfile | 3000 | Node.js API (production) |

## Environment (API)

Set in `docker-compose.yml` or override with a `.env` file in the project root:

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` - Postgres connection
- `JWT_SECRET` - set a strong value in production

## Run API tests against Docker

After `docker compose up -d`:

```bash
npm run test:api
```

The script will login or register using `TEST_EMAIL` / `TEST_PASSWORD` if set, otherwise `admin@test.com` / `password123`.
