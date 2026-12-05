# Installation Guide

This guide takes you from a fresh clone to a running KanjoLab development environment.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| **Node.js** | >= 20.9.0 | Required by Next.js 16 |
| **yarn** | >= 1.22.x | Package manager — **do not use npm** |
| **PostgreSQL** | >= 14.x | Local instance or a hosted provider (e.g. Neon) |
| **Git** | any recent version | |
| **gitleaks** | >= 8.30.x | Only needed for the `yarn validate` quality gate |
| **Gmail account** | — | Only needed for `SEND_MSG_METHOD=ONLINE` (App Password required) |

---

## Step 1: Clone the Repository

```bash
git clone https://github.com/usama-kanjo/full-stacke-project.git
cd authInMern
```

---

## Step 2: Install Dependencies

This project uses **yarn workspaces**. Install everything from the repository root:

```bash
yarn install
```

This installs dependencies for the root, `server`, and `client` workspaces automatically.

---

## Step 3: Environment Variables

### Server Configuration

```bash
cp server/.env.example server/.env
```

Edit `server/.env`. The file has five logical groups:

```env
# ---- Server ----
PORT="3000"
NODE_ENV="development"

# ---- Database target (neon | server | laptop) ----
DB_TARGET="neon"
DATABASE_URL_NEON=""
DATABASE_URL_SERVER=""
DATABASE_URL_LAPTOP=""

# ---- Auth / JWT ----
JWT_SECRET=""                  # generate with: openssl rand -hex 32
JWT_EXPIRES_IN="15m"           # default when unset: 90d
JWT_REFRESH_EXPIRES_IN="30d"   # reserved — not read by the app yet
JWT_COOKIE_EXPIRES="30"        # days; default when unset: 90
COOKIE_DOMAIN=""               # only used in production

# ---- Email (Gmail app password) ----
EMAIL_USERNAME=""
EMAIL_PASSWORD=""
EMAIL_FROM=""
SEND_MSG_METHOD="OFFLINE"      # ONLINE | OFFLINE

# ---- App / Branding ----
COMPANY_NAME="KanjoLab"
BASE_URL="http://localhost:3000"
SUPPORT_EMAIL="support@kanjolab.com"

# ---- CORS (comma-separated) ----
CORS_ORIGINS="http://localhost:3000,http://localhost:3001"

# ---- Rate limiting ----
RATE_LIMIT_DISABLED="false"    # true only for local tests — never in production

# ---- S3 / file storage (Phase 8) ----
S3_ENDPOINT=""
S3_BUCKET=""
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""

# ---- Sentry (Phase 2) ----
SENTRY_DSN=""
```

#### How `DB_TARGET` works

`server/src/config/databaseUrl.ts` selects the connection string:

| `DB_TARGET` | Variable used |
|-------------|---------------|
| `neon` (default) | `DATABASE_URL_NEON` |
| `server` | `DATABASE_URL_SERVER` |
| `laptop` | `DATABASE_URL_LAPTOP` |

If the selected variable is empty, the app falls back to a plain `DATABASE_URL` if one is defined. Only one target needs a value; the others may stay empty.

#### Environment notes

- **`JWT_EXPIRES_IN`** accepts values like `15m`, `1h`, `7d`, or `90d`. The server refuses to start if the format is invalid.
- **`JWT_COOKIE_EXPIRES`** is expressed in **days**.
- **`COOKIE_DOMAIN`** is applied only when `NODE_ENV=production`.
- **`CORS_ORIGINS`** is present in `.env.example` but **not wired into the server yet** — the allowed origin is currently hardcoded to `http://localhost:3001` in `server/src/index.ts`.
- **`JWT_REFRESH_EXPIRES_IN`**, **`S3_*`**, and **`SENTRY_DSN`** are reserved for later phases and are not read by the current code.
- **`RATE_LIMIT_DISABLED=true`** disables all rate limits. Use it only for local tests.

> **Gmail App Password:** For `SEND_MSG_METHOD=ONLINE`, enable 2-Factor Authentication on the Google account and generate an [App Password](https://support.google.com/accounts/answer/185833). A regular password will not work.

### Client Configuration

Create `client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

If omitted, the client falls back to `http://localhost:3000/api/v1`.

---

## Step 4: Database Setup

### Create the Database

For a local PostgreSQL instance:

```bash
createdb kanjolab
# or via psql:
# psql -U postgres -c "CREATE DATABASE kanjolab;"
```

Then set the matching `DATABASE_URL_LAPTOP` (or whichever target you chose) in `server/.env`.

### Run Prisma Migrations

```bash
cd server
yarn db:migrate
```

This applies all existing migrations and regenerates the Prisma client.

Useful database scripts:

```bash
yarn db:generate      # regenerate the Prisma client only
yarn db:push          # push the schema without creating a migration
yarn db:migrate:prod  # apply migrations in production (prisma migrate deploy)
yarn db:studio        # open Prisma Studio
```

> **Seed script:** `yarn db:seed` exists in `package.json`, but `server/prisma/seed.ts` has not been created yet. The command will fail until a seed file is added.

### (Optional) Browse the Database

```bash
cd server
yarn db:studio
```

Prisma Studio opens at `http://localhost:5555`.

---

## Step 5: Start Development Servers

### Run Both Together (Recommended)

```bash
# From the repository root — server (:3000) + client (:3001)
yarn dev
```

### Or Run Separately

#### Terminal 1 — Server (port 3000)

```bash
yarn server
```

Offline email mode (codes printed to the console):

```bash
yarn workspace server dev:offline
```

#### Terminal 2 — Client (port 3001)

```bash
yarn client
```

#### Terminal 3 — Storybook (port 6006)

```bash
yarn workspace client storybook
```

Visit **http://localhost:3001** for the app and **http://localhost:6006** for Storybook.

---

## Quality Gate and CI

The repository enforces two local gates:

| Hook | Command | Purpose |
|------|---------|---------|
| `pre-commit` | `gitleaks git` | Blocks committed secrets |
| `pre-push` | `yarn validate` | Lint + typecheck + full-history secret scan |

From the repository root:

```bash
yarn validate        # lint + typecheck + gitleaks
yarn validate:build  # validate + workspace build (currently blocked by the server build issue below)
```

Install gitleaks first if it is missing (macOS: `brew install gitleaks`, Linux: download the release binary). GitHub Actions run ESLint and gitleaks on pushes and pull requests.

> `yarn validate:build` currently fails because of the server build issue described in [Production Build](#production-build). Use `yarn validate` until it is fixed.

---

## Rate-Limit Acceptance Tests

The rate-limit script hammers a real server, so run it against a fresh instance with rate limiting enabled:

```bash
# Terminal 1 — server with rate limiting enabled (the default)
cd server
RATE_LIMIT_DISABLED=false yarn dev

# Terminal 2 — run the checks
cd server
yarn test:rate-limit
```

The script targets `http://localhost:3000` by default. Override it with `API_BASE_URL`.

> The limiter store is in-memory, so restart the server before rerunning the suite; otherwise counters from the previous run may still be active.

---

## Production Build

### Client

```bash
yarn workspace client build
yarn workspace client start
```

### Server

```bash
cd server
yarn build
```

> **Known issue (P1-13):** `yarn build` runs `tsc && tsc -p tsconfig.scripts.json`. The second step fails because `tsconfig.scripts.json` does not include Node types for the `scripts/` folder. Compiling only the server source works:
>
> ```bash
> cd server
> yarn tsc
> ```
>
> Because the `start` script calls `npm run build`, it also fails until this issue is fixed. Track it in [Development → Known Issues](Development.md#known-issues).

For production, also set `NODE_ENV=production`, configure PostgreSQL and `COOKIE_DOMAIN`, and review [Deployment](Deployment.md).

---

## Available Scripts

### Root (yarn workspaces)

| Script | Description |
|--------|-------------|
| `yarn dev` | Run server + client concurrently |
| `yarn server` | Start the server in dev mode (port 3000) |
| `yarn client` | Start the client in dev mode (port 3001) |
| `yarn build` | Build all workspaces |
| `yarn lint` | Lint all workspaces |
| `yarn typecheck` | Typecheck all workspaces |
| `yarn validate` | Lint + typecheck + gitleaks history scan |
| `yarn validate:build` | Validate, then build all workspaces |
| `yarn prepare` | Install husky hooks |

### Server

Run these from `server/` (or prefix with `yarn workspace server`).

| Script | Description |
|--------|-------------|
| `yarn dev` | Start dev server with hot reload (port 3000) |
| `yarn dev:debug` | Start dev server with the Node inspector |
| `yarn dev:offline` | Start dev server in offline email mode |
| `yarn build` | Compile TypeScript (known to fail on `tsconfig.scripts.json`) |
| `yarn start` | Build + run in production mode (blocked by the build issue) |
| `yarn hash` | Generate a password hash |
| `yarn test` | Run the compiled test suite |
| `yarn test:rate-limit` | Run rate-limit acceptance checks |
| `yarn lint` | Lint `src/` |
| `yarn lint:fix` | Lint and auto-fix |
| `yarn typecheck` | TypeScript check without emit |
| `yarn db:generate` | Regenerate the Prisma client |
| `yarn db:migrate` | Run development migrations |
| `yarn db:migrate:prod` | Apply migrations in production |
| `yarn db:push` | Push the schema without a migration |
| `yarn db:studio` | Open Prisma Studio (port 5555) |
| `yarn db:seed` | Seed the database (seed file not created yet) |

### Client

Run these from `client/` (or prefix with `yarn workspace client`).

| Script | Description |
|--------|-------------|
| `yarn dev` | Start Next.js (`next dev`); root `yarn dev` runs it while the server holds 3000, so Next falls back to 3001 |
| `yarn build` | Build for production |
| `yarn start` | Start the production build |
| `yarn lint` | Run ESLint |
| `yarn typecheck` | TypeScript check without emit |
| `yarn storybook` | Start Storybook on port 6006 |
| `yarn build-storybook` | Build the static Storybook site |
| `yarn plop` | Interactive component scaffold generator |
| `yarn plop:atom` | Scaffold a new atom |
| `yarn plop:molecule` | Scaffold a new molecule |
| `yarn plop:organism` | Scaffold a new organism |
| `yarn plop:page` | Scaffold a new App Router page |

> From the repository root, prefix Plop commands with the workspace: `yarn workspace client plop:atom`.

---

## Troubleshooting

### Port Already in Use

```bash
lsof -i :3000
lsof -i :3001

kill -9 <PID>
```

### Prisma Client Not Found

```bash
cd server
yarn db:generate
```

### PostgreSQL Connection Refused

```bash
# Linux
sudo systemctl start postgresql

# macOS
brew services start postgresql
```

### `Veritabani URL bulunamadi` (Database URL not found)

The selected `DB_TARGET` has no connection string. Set `DATABASE_URL_NEON`, `DATABASE_URL_SERVER`, or `DATABASE_URL_LAPTOP` — or define a fallback `DATABASE_URL`.

### `JWT_SECRET is not defined` / `Invalid JWT_EXPIRES_IN format`

- Set `JWT_SECRET` in `server/.env` (`openssl rand -hex 32`).
- `JWT_EXPIRES_IN` must match `^\d+[dhms]$` — for example `15m`, `1h`, `7d`, `90d`.

### `yarn validate` Fails Because gitleaks Is Missing

Install gitleaks and confirm it is on `PATH`:

```bash
gitleaks version
```

### Frequent `429 Too Many Requests` While Testing

Set `RATE_LIMIT_DISABLED=true` for the test server, or restart the server to clear the in-memory counters.

### Server Build Fails on `tsconfig.scripts.json`

This is the known P1-13 issue. Use `yarn typecheck` for the server source, or run `cd server && yarn tsc` to compile `src/` only. See [Development → Known Issues](Development.md#known-issues).

### TypeScript Compilation Errors

```bash
cd server
yarn typecheck

cd ../client
yarn typecheck
```

### Client Cannot Reach the API

Confirm `client/.env.local` contains:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

Also confirm the server allows the client origin (`http://localhost:3001` today; `CORS_ORIGINS` is not wired yet).
