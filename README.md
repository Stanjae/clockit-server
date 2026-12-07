# Clockit Server

A Node.js, Express, and TypeScript backend using PostgreSQL, Drizzle ORM, and
Better Auth. The project is in its foundation stage.

## Prerequisites

- Node.js and pnpm. The CI configuration uses Node.js 26.13.1 and pnpm 9.15.4.
- Docker with Docker Compose.

Run the following commands from the project directory.

## Local setup

1. Install dependencies and create a local environment file:

   ```sh
   pnpm install --frozen-lockfile
   cp .env.example .env
   ```

2. Edit `.env`. Set a local `POSTGRES_PASSWORD`, and use the same password in
   `DATABASE_URL`. The supplied Compose configuration uses the `clockit` user
   and database and exposes PostgreSQL on `localhost:5432`. URL-encode special
   characters in the password in `DATABASE_URL`.

   Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters.
   Review `WEB_ORIGIN` and `BETTER_AUTH_URL` for your local setup. The API
   defaults to port 4000.

3. Start PostgreSQL and apply the existing migrations. Migration
   `0002_ambiguous_snowbird.sql` drops the old `users` table and its data; review
   it and back up any data you need before applying it to an existing database.

   ```sh
   docker compose up -d
   docker compose ps
   pnpm db:migrate
   ```

4. Start the API:

   ```sh
   pnpm dev
   ```

The `.env` and `.env.test` files are ignored by Git. Never commit credentials.
Compose initializes the database password when its data volume is first created;
changing `.env` later does not change the existing database password.

## Health endpoints

With the API running on the default port:

```sh
curl -i http://localhost:4000/health/live
curl -i http://localhost:4000/health/ready
```

`/health/live` checks that the API responds. `/health/ready` runs a database
query and returns 503 if it fails. `/api/v1/health` is also available.

## Authentication

Better Auth handles email/password sign-up and sign-in under `/api/auth`.
Sessions use cookies; `WEB_ORIGIN` is the trusted frontend origin and
`BETTER_AUTH_URL` is the API's public base URL. Email verification, password
recovery, and passkeys are not configured. Do not treat this setup as
production-ready until those requirements and deployment security are addressed.

## Database migrations

After changing a schema in `src/db/schema`, generate and review the SQL under
`src/db/migrations`, then apply it:

```sh
pnpm db:generate
pnpm db:migrate
```

Commit the generated migrations with the schema changes. `pnpm db:sync` runs
both commands in sequence, but applies migrations without a review step. For
deployment, apply reviewed, committed migrations as a controlled step.
`pnpm db:studio` opens Drizzle Studio.

## Tests and checks

The database tests require a separate local database named `clockit_test`.
Never point tests at a production database.

1. With the Compose database running, create the test database once:

   ```sh
   docker compose exec postgres createdb -U clockit clockit_test
   ```

2. Create `.env.test` from `.env.example` and fill in valid values. Set
   `DATABASE_URL` to the local `clockit_test` database with the configured
   PostgreSQL credentials. The other required environment variables must also
   be valid.

3. Apply migrations and run tests:

   ```sh
   DOTENV_CONFIG_PATH=.env.test NODE_ENV=test pnpm db:migrate
   DOTENV_CONFIG_PATH=.env.test NODE_ENV=test pnpm test
   ```

These commands use POSIX shell syntax. Existing exported environment variables
take precedence over values loaded from `.env.test`; make sure `DATABASE_URL`
points to the intended test database. For watch mode, use the same environment
prefix with `pnpm test:watch`.

`pnpm check` runs linting, both type-checks, test migrations, tests, and a
build. It requires a local database named `clockit_test` with no URL query
parameters and stops on the first failure. Husky runs this command before both
commits and pushes, so keep PostgreSQL running and `.env.test` configured. Install dependencies with the
`prepare` script enabled to install the hooks. A failing check blocks the Git
operation; CI runs the checks independently.

Other checks:

```sh
pnpm lint
pnpm typecheck
pnpm typecheck:test
pnpm build
```

`pnpm start` runs the built output. The GitHub Actions workflow in
`.github/workflows/ci.yml` defines lint, type-check, migration, test, and build
steps using a temporary PostgreSQL database.
