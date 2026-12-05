# Deployment

This page describes how to take KanjoLab from a local checkout to a production deployment.

> **Status:** There is no automated deployment pipeline yet. The steps below are the manual procedure. Order management is not implemented, so the deployed app currently exposes the auth, profile, and settings features only.

---

## Overview

| Component | Recommended target |
|-----------|--------------------|
| **Client** | Vercel, or any Node host running `next start` |
| **Server** | A Node host (VPS, Render, Railway, Fly.io…) running the compiled Express app |
| **Database** | Managed PostgreSQL (Neon, Supabase, RDS…) |
| **Email** | Gmail SMTP with an App Password (`SEND_MSG_METHOD=ONLINE`) |

The client and server are separate origins in development (`:3001` and `:3000`). In production you can either keep them on separate domains or put both behind one reverse proxy with `/api` routed to the server.

---

## 1. Production Environment Variables

Start from `server/.env.example` and override the values below.

```env
NODE_ENV="production"
PORT="3000"

# Database
DB_TARGET="server"                     # or "neon"
DATABASE_URL_SERVER="postgresql://..."

# Auth
JWT_SECRET="<64-char random hex>"      # openssl rand -hex 32
JWT_EXPIRES_IN="15m"                   # or "1h"/"7d"
JWT_COOKIE_EXPIRES="30"                # days
COOKIE_DOMAIN=".kanjolab.com"          # only applied when NODE_ENV=production

# Email
SEND_MSG_METHOD="ONLINE"
EMAIL_USERNAME=""
EMAIL_PASSWORD=""                      # Gmail App Password
EMAIL_FROM=""
COMPANY_NAME="KanjoLab"
BASE_URL="https://kanjolab.com"
SUPPORT_EMAIL="support@kanjolab.com"

# Rate limiting — keep enabled
RATE_LIMIT_DISABLED="false"

# CORS (currently NOT read by the code — see below)
CORS_ORIGINS="https://kanjolab.com"
```

For the client, set the production API URL at build time:

```env
NEXT_PUBLIC_API_URL=https://api.kanjolab.com/api/v1
```

`NEXT_PUBLIC_*` values are baked into the client bundle, so they must be present **before** `next build`.

### Reserved variables

`JWT_REFRESH_EXPIRES_IN`, `S3_*`, and `SENTRY_DSN` exist in `.env.example` but are **not read by the current code**. They are placeholders for later phases.

---

## 2. Database Migration

Apply migrations **before** starting the new server version:

```bash
cd server
DB_TARGET=server DATABASE_URL_SERVER="postgresql://..." yarn db:migrate:prod
```

`db:migrate:prod` runs `prisma migrate deploy`, which applies pending migrations without prompting.

Notes:

- The Prisma CLI reads its URL through `prisma.config.ts` → `src/config/databaseUrl.ts`, so the same `DB_TARGET` logic applies to CLI commands.
- The server exits with code `1` if it cannot connect to PostgreSQL, so a failed migration or wrong URL fails fast.
- `yarn db:push` is for prototyping only — never use it in production.
- `yarn db:seed` currently fails because `server/prisma/seed.ts` does not exist.

---

## 3. Build and Run the Server

```bash
cd server
yarn build
NODE_ENV=production node dist/index.js
```

> **Known issue (P1-13):** `yarn build` runs `tsc && tsc -p tsconfig.scripts.json`. The second step fails because `tsconfig.scripts.json` does not include Node types for `scripts/`. Until this is fixed:
>
> - Compile only the server source with `cd server && yarn tsc`, then run `node dist/index.js`.
> - `yarn start` is also affected: its script is `npm run build && NODE_ENV=production node dist/index.js`, so it fails for the same reason.
>
> Track the fix in [Development → Known Issues](Development.md#known-issues).

Other operational notes:

- The app sets `trust proxy` to `1`, which is correct behind a single reverse proxy. Adjust it if you have a different proxy chain, otherwise rate limiting will key on the proxy IP.
- There is no dedicated health endpoint. A successful start logs `PRISMA POSTGRESQL CONNECTED` plus the server time and PostgreSQL version. Use a TCP check on `PORT` or a request to `/api/v1/user/login` (expect `400`) for uptime monitoring.
- The server shuts down on `unhandledRejection`; make sure your process manager restarts it.

### Process manager example (systemd)

```ini
[Unit]
Description=KanjoLab API
After=network.target

[Service]
WorkingDirectory=/srv/kanjolab/server
EnvironmentFile=/srv/kanjolab/server/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
User=kanjolab

[Install]
WantedBy=multi-user.target
```

---

## 4. Build and Run the Client

```bash
yarn workspace client build
yarn workspace client start
```

`next start` defaults to port `3000`. On a single host this collides with the API — pass a port explicitly (`next start -p 3001`) or run behind a reverse proxy that maps the public domain to the client port.

On Vercel, set the project root to `client/` and add `NEXT_PUBLIC_API_URL` in the project settings.

---

## 5. Cookies and HTTPS

The JWT is stored in an `httpOnly` cookie with `SameSite=Lax` and `Secure` in production.

- **Serve both client and API over HTTPS.** With `NODE_ENV=production` the cookie is `Secure`, so it will not be sent over plain HTTP.
- Set `COOKIE_DOMAIN` when the API and client share a parent domain (for example `.kanjolab.com`). It is ignored in development.
- The client sends cookies with `withCredentials: true`, so CORS must return `Access-Control-Allow-Credentials: true` (it does) and must not use `Access-Control-Allow-Origin: *`.

---

## 6. CORS and Reverse Proxy

The server currently hardcodes the allowed origin in `server/src/index.ts`:

```ts
const allowedOrigins = ["http://localhost:3001"];
```

`CORS_ORIGINS` is defined in `.env.example` but **is not wired into the code**. Until that is fixed, update the hardcoded array and rebuild:

```ts
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? ["https://kanjolab.com"]
    : ["http://localhost:3001"];
```

Reverse proxy sketch (Caddy example):

```
kanjolab.com {
    reverse_proxy 127.0.0.1:3001
}

api.kanjolab.com {
    reverse_proxy 127.0.0.1:3000
}
```

Keep the client origin and the CORS allow-list in sync; a mismatch produces browser CORS errors and login will appear to succeed while the cookie is not usable by the client.

---

## 7. Rate Limiting in Production

Rate limiting is **on by default**. Never ship with `RATE_LIMIT_DISABLED=true`.

The store is in-memory (`express-rate-limit` default):

- Counters reset when the process restarts.
- Counters are **not shared** between instances, so with 2+ replicas each has its own budget.
- For horizontal scaling, move to a shared store (for example `rate-limit-redis`) and update `server/src/middlewares/rateLimitMiddleware.ts`.

---

## 8. Deployment Checklist

- [ ] `NODE_ENV=production` on the server
- [ ] Strong, unique `JWT_SECRET` (`openssl rand -hex 32`)
- [ ] `JWT_EXPIRES_IN` matches `^\d+[dhms]$`
- [ ] `JWT_COOKIE_EXPIRES` and `COOKIE_DOMAIN` set for the production domain
- [ ] `DB_TARGET` + matching `DATABASE_URL_*` point at the production database
- [ ] `yarn db:migrate:prod` executed
- [ ] `RATE_LIMIT_DISABLED` unset or `false`
- [ ] CORS origin updated in `server/src/index.ts` (or `CORS_ORIGINS` wired) and matches the client origin exactly
- [ ] `NEXT_PUBLIC_API_URL` set before `next build`
- [ ] HTTPS enabled for both client and API
- [ ] `SEND_MSG_METHOD=ONLINE` with a valid Gmail App Password (or accept console-only codes — not useful in production)
- [ ] Server build issue (P1-13) worked around or fixed
- [ ] Process manager / platform restarts the API on crash
- [ ] Backups configured for PostgreSQL
- [ ] Uptime check in place

---

## 9. Post-Deploy Smoke Test

1. Open the client URL and register a new account.
2. Receive the verification mail (or check server logs if OFFLINE) and verify the email.
3. Complete the profile and confirm the dashboard loads.
4. Log out, log in again, open Profile and Settings.
5. Confirm the `token` cookie is `HttpOnly`, `Secure`, and present for the API domain.
6. Trigger a rate limit (for example 6 failed logins) and confirm a `429` response.
7. Restart the server and confirm it reconnects to PostgreSQL.

---

## 10. Known Deployment Limitations

| Limitation | Impact |
|------------|--------|
| Server `yarn build` / `yarn start` fail on `tsconfig.scripts.json` (P1-13) | Must compile `src/` manually |
| `CORS_ORIGINS` is not read | Production origin must be hardcoded |
| In-memory rate-limit store | Not shared across instances |
| No health endpoint | Use a TCP/HTTP probe |
| No refresh-token flow (`JWT_REFRESH_EXPIRES_IN` unused) | Users must log in again after token expiry |
| Client auth state is in memory | A hard refresh logs the user out |
| No automated deploy pipeline | Manual build and migrate steps |

---

## Related

- [Installation](Installation.md)
- [Development](Development.md)
- [Database](Database.md)
- [Security](Security.md)
- [API Documentation](API-Documentation.md)
