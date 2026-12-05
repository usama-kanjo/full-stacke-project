# Frequently Asked Questions

## General

### What is KanjoLab?

KanjoLab is a dental lab order management system that connects dentists and lab technicians. Dentists will create work orders for prosthetic/dental work and assign them directly to technicians, with full status tracking.

### Who is this platform for?

Two roles:

- **Dentists** — Create and assign dental work orders
- **Lab Technicians** — Receive, work on, and complete orders

### What is the current status of the project?

- **Backend** (API, database, auth, rate limiting) — complete and working.
- **Frontend** — auth modal flow, dashboard home, profile, and settings are complete.
- **Order management** — not started; no order API routes or UI pages exist yet.

### Is KanjoLab free and open-source?

Yes, it is open-source under the ISC license. See [`LICENSE`](../LICENSE).

---

## Registration & Account

### What are the password requirements?

- Minimum 8 characters
- At least one uppercase letter (A–Z)
- At least one number (0–9)

### I didn't receive the verification email. What should I do?

1. Check your spam/junk folder.
2. In development, check the **server console** — `SEND_MSG_METHOD=OFFLINE` prints the code there.
3. Click the **resend** button in the verification modal (max 3 requests/hour).
4. If using ONLINE mode, verify the Gmail App Password and `EMAIL_USERNAME`/`EMAIL_PASSWORD` values.

### My verification code expired. What now?

Verification codes are valid for **10 minutes**. Resend a new code from the verification modal.

### Can I change my email address?

Not yet. Email changes are not supported.

### Can I delete my account?

Account deletion is not available through the UI. Contact the maintainer if you need an account removed.

---

## Roles

### Can I change my role after completing my profile?

No. The role is written once during profile completion and cannot be switched between `DENTIST` and `LAB_TECHNICIAN`.

### What happens if I choose the wrong role?

There is no self-service role change. Register with a different email or contact the maintainer.

---

## Authentication & Security

### How are passwords stored?

Passwords are hashed with **bcryptjs** (salt rounds: 10). Plain passwords are never stored.

### How does authentication work?

The server signs a **JWT** and stores it in an **httpOnly `token` cookie**:

- Not accessible to client-side JavaScript (XSS mitigation)
- Sent automatically by the browser
- `SameSite=Lax`; `Secure` in production
- Cleared on logout

### Is there a Bearer token option?

The auth middleware accepts `Authorization: Bearer <token>`. However, the JSON responses of `/register` and `/login` **do not include the token** — it is only set as an httpOnly cookie. To use Bearer auth, extract the token from the `Set-Cookie` header (or a cookie jar) and send it manually.

### What happens when my token expires?

Token lifetime is controlled by `JWT_EXPIRES_IN` (default `90d` if unset; the example `.env` uses `15m`). The cookie lifetime is controlled by `JWT_COOKIE_EXPIRES` (days, default `90`). After expiration, log in again.

### Does the client redirect automatically on 401?

Not globally. The Axios interceptor turns API errors into rejected promises, and forms show toast messages. The dashboard redirects to `/` when the auth context has no user. There is no 401 interceptor that redirects every request to a login page.

### Is there rate limiting?

Yes. Global and per-endpoint limits apply under `/api/v1`:

| Action | Limit |
|--------|-------|
| Global | 300 requests / 15 min / IP |
| Login | 5 / 15 min / IP |
| Register | 3 / hour / IP |
| Verify email | 10 / 15 min / IP |
| Reset password | 5 / 15 min / IP |
| Forgot password | 3 / hour / email |
| Resend code | 3 / hour / account |

Exceeding a limit returns `429` with **“Too many requests. Please try again later.”** The store is in-memory, so restarting the server clears it.

---

## Email

### What email service does the platform use?

**Nodemailer** with **Gmail SMTP**. ONLINE mode requires a Gmail account with an App Password.

### What are ONLINE and OFFLINE modes?

- **ONLINE** (`SEND_MSG_METHOD=ONLINE`): sends real email through Gmail SMTP.
- **OFFLINE** (`SEND_MSG_METHOD=OFFLINE`): prints the 6-digit code to the server console.

### Can I use a different email provider?

Yes. Change the `transporter` configuration in `server/src/services/emailService.ts` to any SMTP provider.

---

## Orders

### Can I create orders?

Not yet. Order management is **under development**. The database schema (`Order` model and `OrderStatus` enum) is ready, but API routes and UI pages do not exist.

### Why do the Orders and New Order sidebar links fail?

They point to `/dashboard/orders` and `/dashboard/orders/new`, which have not been implemented. They will start working with order management.

### How will order assignment work?

Orders use a **direct assignment model** — the dentist will select a specific technician. There is no bidding system.

### What order statuses are available?

- **PENDING** — Dentist created the order, technician assigned
- **IN_PROGRESS** — Technician accepted and is working on it
- **COMPLETED** — Technician finished the work
- **CANCELLED** — Order was cancelled

---

## Frontend Architecture

### What is the Atomic Design Pattern?

A methodology for building design systems in five levels:

- **Atoms** — Smallest UI units (Button, Input, Label, Icon…)
- **Molecules** — Combinations of atoms (FormField, Card, Modal…)
- **Organisms** — Complex sections (LoginForm, Header, Sidebar…)
- **Templates** — Page layouts (AuthTemplate, DashboardTemplate)
- **Pages** — App Router routes (`/`, `/dashboard`…)

### What components exist today?

- **Atoms (7):** Button, Badge, Input, Label, Icon, Spinner, Typography
- **Molecules (10):** FormField, PasswordInput, Card, Avatar, Modal, Toast, Tabs, Dropdown, Checkbox, Toggle
- **Organisms (12):** AuthModal, LoginForm, RegisterForm, EmailVerificationForm, ForgotPasswordForm, ResetPasswordForm, Header, Sidebar, ProfileCompletionForm, DashboardHome, DashboardProfile, DashboardSettings
- **Templates (2 active):** AuthTemplate, DashboardTemplate

### Can I browse the UI components?

Yes:

```bash
yarn workspace client storybook
# → http://localhost:6006
```

### What is Plop?

Plop scaffolds components that follow the Atomic Design structure. From the repository root:

```bash
yarn workspace client plop:atom      # New atom
yarn workspace client plop:molecule  # New molecule
yarn workspace client plop:organism  # New organism
yarn workspace client plop:page      # New page
```

Inside `client/`, `yarn plop` opens the interactive menu.

---

## Development

### How do I reset the database?

```bash
cd server
yarn prisma migrate reset
```

This drops all data and reapplies migrations.

### How do I view the database?

```bash
cd server
yarn db:studio
```

Prisma Studio opens at `http://localhost:5555`.

### How do I seed the database?

`yarn db:seed` is defined, but `server/prisma/seed.ts` does not exist yet, so the command currently fails.

### How do I run the linter?

```bash
# Everything (from the repository root)
yarn lint

# Server only
cd server
yarn lint

# Client only
cd client
yarn lint
```

### How do I run TypeScript checks?

```bash
# Everything
yarn typecheck

# Server only
cd server
yarn typecheck

# Client only
cd client
yarn typecheck
```

### What does `yarn validate` do?

From the repository root it runs:

1. ESLint across the workspaces
2. TypeScript checks for client and server
3. A gitleaks scan of the full git history

It requires gitleaks to be installed. husky runs it on `pre-push` and runs gitleaks on `pre-commit`.

### What ports does the application use?

| Service | URL |
|---------|-----|
| Server | `http://localhost:3000` |
| Client | `http://localhost:3001` (when the server already holds 3000) |
| Storybook | `http://localhost:6006` |
| Prisma Studio | `http://localhost:5555` |

> **Known issue:** `client/package.json` runs plain `next dev` without `-p 3001`. With `yarn dev`, the server takes 3000 and Next falls back to 3001. If you start the client alone, pin the port: `yarn workspace client dev -p 3001`. Otherwise CORS will reject the request because the server allows only `http://localhost:3001`.

### What package manager does this project use?

**yarn only**. Never npm. The repository uses yarn workspaces.

### Why is my client showing `NEXT_PUBLIC_API_URL` errors?

Create `client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

The code falls back to that URL if the variable is missing, but setting it explicitly avoids surprises.

### Why does the server build fail?

`yarn build` runs `tsc && tsc -p tsconfig.scripts.json`. The second command fails because `tsconfig.scripts.json` does not include Node types for `scripts/`. This is a known pre-existing issue (P1-13). Compile only the source with `cd server && yarn tsc`, or use `yarn typecheck`.

---

## Deployment

### Can I deploy this to production?

Yes, with caveats:

1. Set `NODE_ENV=production` on the server.
2. Set `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_EXPIRES`, and `COOKIE_DOMAIN`.
3. Point `DB_TARGET` at a production database and run `yarn db:migrate:prod`.
4. Build the client with `yarn workspace client build`.
5. Update CORS to allow your production origin — **`CORS_ORIGINS` is not wired yet**; edit `allowedOrigins` in `server/src/index.ts`.
6. Configure Gmail SMTP (`SEND_MSG_METHOD=ONLINE`) or accept console-only codes.
7. Replace the in-memory rate-limit store with a shared store (Redis) if you run more than one instance.
8. Fix or work around the server build issue (P1-13) before relying on `yarn start`.

See [Deployment](Deployment.md) for a full checklist.

---

## Troubleshooting

### I get CORS errors in the browser

The server currently allows only `http://localhost:3001` (hardcoded in `server/src/index.ts`). Make sure the client runs on that origin and that Axios uses `withCredentials: true` (it does by default in `client/src/lib/api.ts`).

### I get "Route not found" errors

All routes are prefixed with `/api/v1`. For example, use `POST /api/v1/user/login`, not `/api/v1/login`.

### I get frequent 429 responses

You hit a rate limit. Wait for the window to reset, restart the dev server, or set `RATE_LIMIT_DISABLED=true` for local tests only.

### Prisma connection errors

Ensure PostgreSQL is running and the connection string for your `DB_TARGET` is set:

```
postgresql://USER:PASSWORD@HOST:PORT/DATABASE
```

### The development server crashes on startup

Check for:

- Missing `server/.env`
- Missing or invalid `JWT_SECRET`
- Invalid `JWT_EXPIRES_IN` format (use values like `15m`, `7d`, `90d`)
- Missing database URL for the selected `DB_TARGET`
- PostgreSQL not running
- Port 3000 or 3001 already in use

### The dashboard sends me back to `/` after refresh

Auth state is kept in React memory, not persisted. Log in again; cookie-based persistence is a known limitation.

### I found a bug. How do I report it?

Open a GitHub issue with:

- A clear description
- Steps to reproduce
- Expected vs actual behavior
- Server logs (if applicable)

For security vulnerabilities, follow [`SECURITY.md`](../SECURITY.md) instead of opening a public issue.
