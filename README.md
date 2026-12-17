# Pidan Khmer Silk POS

Full-stack Point-of-Sale and Inventory Management System built with **Nuxt 4** (`front-end/`), **NestJS 11 + TypeORM** (`back-end/`), and **PostgreSQL 16**.

## Start with Docker Compose (Recommended)

1. Create `.env` from `.env.example` at the repository root and set `DATABASE_PASSWORD`. If you already have a database volume, use its existing credentials.
2. Run `docker compose up -d --build`. The API applies pending PostgreSQL migrations automatically before starting.
3. Set `ADMIN_PASSWORD` in your terminal environment, then run:
   ```bash
   docker compose exec -e ADMIN_PASSWORD backend npm run create-admin:prod
   ```
   to create the first administrator (default username: `admin`).
4. Open [the POS](http://localhost:3000) and sign in. Check [API health](http://localhost:4000/api/v1/health) if the frontend cannot connect.

Compose publishes the frontend and API on localhost. See [back-end/README.md](back-end/README.md) for HTTPS configuration, backups, local non-Docker development, and PostgreSQL integration tests.

## Importing Legacy BPAS Data (MySQL Backup -> PostgreSQL)

If you have a legacy MySQL BPAS backup file (for example `db-backup-on-2026-12-08-09-49-07.txt`), keep it **outside Git** (never commit customer/sales dumps) and run the idempotent importer from `back-end/`:

1. **Dry-run first (safe preview, no DB writes):**
   ```bash
   cd back-end
   npm run import:bpas -- --file "C:\path\to\db-backup.txt" --dry-run
   ```
2. **Live import into PostgreSQL** (after migrations have run and PostgreSQL is up):
   ```bash
   cd back-end
   npm run import:bpas -- --file "C:\path\to\db-backup.txt"
   ```
   Or when running via Docker Compose (copying the backup temporarily into the container or mounting it):
   ```bash
   docker compose cp "C:\path\to\db-backup.txt" backend:/tmp/bpas-backup.txt
   docker compose exec backend npm run import:bpas:prod -- --file /tmp/bpas-backup.txt
   docker compose exec backend rm -f /tmp/bpas-backup.txt
   ```

The importer loads **units, categories, products (with warehouse stock), and historical sales + sale lines** inside a single transaction, skips legacy user passwords (so you keep secure bcrypt accounts), and is safe to re-run without creating duplicate records.

## Development Checks

Use Node.js 24 and install dependencies in each package. In PowerShell, use `npm.cmd` if script execution is restricted.

| Directory | Commands |
| --- | --- |
| [back-end](back-end) | `npm test -- --runInBand`, `npm run build`, and `npm run test:e2e` (with a dedicated PostgreSQL test instance) |
| [front-end](front-end) | `node --test tests/*.test.mjs` and `npm run build` |

The [CI workflow](.github/workflows/ci.yml) runs both sets of checks, builds both Alpine images, and runs a Chromium smoke test with separate cashier and owner sessions.

To run the browser smoke test locally, build the images with `docker compose build`. Install `playwright-core@1.65.2` in a temporary npm prefix and set `PIDAN_BROWSER_DIR` to that prefix. Set `PIDAN_CHROME_PATH` to a Chrome executable or install Chromium with Playwright, then run `node test/run-pos-browser-smoke.cjs`.
