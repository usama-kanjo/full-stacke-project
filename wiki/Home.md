# KanjoLab — Dental Lab Order Management System

**KanjoLab** is a full-stack web application that streamlines the workflow between dentists and dental lab technicians. Dentists create prosthetic/dental work orders and assign them directly to lab technicians, with status tracking from creation to completion.

Active development branch: **`refactor/frontend-rewrite`** — the frontend is being rebuilt from scratch with the **Atomic Design Pattern**. The backend is complete and unchanged.

---

## Documentation

| Guide | What it covers |
|-------|----------------|
| [Installation](Installation.md) | Prerequisites, environment variables, database setup, scripts, troubleshooting |
| [User Guide](User-Guide.md) | End-to-end usage of the auth flow, dashboard, profile, and settings |
| [API Documentation](API-Documentation.md) | All endpoints, request/response examples, rate limits, error format |
| [Architecture](Architecture.md) | Monorepo layout, Atomic Design, server layers, auth and data flow |
| [Database](Database.md) | Prisma models, enums, migrations, `DB_TARGET` setup |
| [Development](Development.md) | Scripts, quality gate, CI, branch rules, Plop and Storybook |
| [Deployment](Deployment.md) | Production build, migrations, cookies/CORS, operational checklist |
| [Security](Security.md) | Password hashing, JWT cookies, rate limiting, secret scanning |
| [FAQ](FAQ.md) | Common questions and known limitations |

---

## Current Status

| Area | Status |
|------|--------|
| **Backend** (Express 5 + Prisma + PostgreSQL) | ✅ Complete — auth, profile, password, email, and rate limiting endpoints work |
| **Frontend** (Next.js 16 + React 19) | 🚧 Auth modal flow, dashboard home, profile, and settings are complete; order management is next |
| **Database** | ✅ Schema and 8 migrations are in place |
| **Component system** | ✅ 7 atoms, 10 molecules, 12 organisms, 2 templates + Storybook stories |
| **Order management** | ⏳ Not started — no API routes or UI pages yet |

The backend is fully functional. Work on this branch focuses on the frontend and documentation.

---

## Features

- **Secure Authentication** — Register, login, email verification with a 6-digit code, password reset
- **Role-Based Access** — Dentist and Lab Technician roles with separate profiles and dashboard navigation
- **Profile Management** — Complete your profile after registration with role-specific fields (clinic info for dentists, lab info for technicians)
- **Dashboard** — Role-based header, sidebar navigation, profile view/edit, and password settings
- **Rate Limiting** — Per-endpoint and global limits on authentication and API traffic
- **Email Notifications** — Verification and reset codes via Gmail SMTP (ONLINE) or the server console (OFFLINE)
- **Order Management** — *(coming soon)* Create, assign, track, and complete dental work orders
- **Component System** — Atomic Design, CSS Modules, design tokens, Storybook, Plop, and zod validation

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, CSS Modules |
| **Architecture** | Atomic Design Pattern (`atoms/` → `molecules/` → `organisms/` → `templates/`) |
| **HTTP Client** | Axios with response interceptor |
| **Notifications** | Sonner |
| **Validation** | zod (client) + express-validator (server) |
| **Component Dev** | Storybook 10 |
| **Code Scaffolding** | Plop |
| **Backend** | Express.js 5, TypeScript, ESM |
| **Database** | PostgreSQL via Prisma ORM v7 (`@prisma/adapter-pg`) |
| **Auth** | JWT (httpOnly cookie + Bearer fallback), bcryptjs |
| **Email** | Nodemailer (Gmail SMTP) with ONLINE/OFFLINE modes |
| **Rate Limiting** | `express-rate-limit` (in-memory store) |

### Tooling & Quality

- **Package manager:** yarn workspaces only (never npm)
- **Linting:** `@antfu/eslint-config`
- **Quality gate:** `yarn validate` (lint + typecheck + gitleaks history scan)
- **Git hooks:** husky (gitleaks on commit, `validate` on push)
- **CI:** GitHub Actions (lint, gitleaks, release drafter, labeler)

### Planned Dependencies

- **Socket.IO** — Real-time notifications
- **next-intl / react-i18next** — Arabic + English UI with RTL support
- **Global state management** — TBD (Context API / Zustand / Redux)

---

## System Architecture

```
┌──────────────────────────────────┐       ┌──────────────────────────────┐
│   Next.js Client (localhost:3001)│ ───→  │   Express.js Server          │
│                                  │       │   (localhost:3000)           │
│   Atomic Design UI (CSS Modules) │       │                              │
│   Storybook / Plop / zod         │       │  Rate limiter → Routes       │
└──────────────────────────────────┘       │  → Controllers → Services    │
                                           │  → Prisma ORM                │
                                           └──────────┬───────────────────┘
                                                      │
                                                      ▼
                                              ┌────────────────┐
                                              │   PostgreSQL   │
                                              │   Database     │
                                              └────────────────┘
```

See [Architecture](Architecture.md) for details.

---

## Project Structure

```
authInMern/
├── client/                     # Next.js 16 frontend
│   └── src/
│       ├── app/                # App Router pages (/, /dashboard, /dashboard/profile, /dashboard/settings)
│       ├── assets/             # Static assets (fonts)
│       ├── components/
│       │   ├── atoms/          # Smallest UI units
│       │   ├── molecules/      # Combined atoms
│       │   ├── organisms/      # Complex sections
│       │   ├── templates/      # Page layouts
│       │   └── index.ts        # Barrel exports
│       ├── context/            # AuthContext
│       ├── hooks/              # useAuth, useForm, useDebounce, useAuthModal
│       ├── lib/                # Axios client + zod schemas
│       ├── services/           # authService API layer
│       ├── tokens/             # Design tokens (colors, spacing, typography)
│       └── types/              # TypeScript declarations
├── server/                     # Express.js backend
│   ├── prisma/                 # Schema + 8 migrations
│   ├── prisma.config.ts        # Prisma CLI datasource config
│   ├── scripts/                # Test and utility scripts
│   └── src/
│       ├── config/             # DB, database URL, JWT configuration
│       ├── controllers/        # Request handlers
│       ├── generated/          # Generated Prisma client
│       ├── middlewares/        # Auth, error, validation, rate limiting
│       ├── routes/v1/          # API route definitions
│       ├── services/           # Business logic
│       ├── types/              # Express type augmentation
│       ├── utils/              # ApiError class
│       └── validators/         # express-validator chains
├── wiki/                       # Project documentation (this folder)
├── docs/                       # Turkish and Arabic README translations
├── Plans/                      # 12-month roadmap (EN/TR/AR)
├── memory-bank/                # Project context and progress tracking
└── .github/                    # CI workflows and repository templates
```

---

## Quick Start

**Important:** This project uses **yarn** as its package manager — never npm.

```bash
# 1. Clone and install dependencies (root + workspaces)
git clone https://github.com/usama-kanjo/full-stacke-project.git
cd authInMern
yarn install

# 2. Set up environment variables
cp server/.env.example server/.env
echo "NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1" > client/.env.local

# 3. Apply database migrations
cd server
yarn db:migrate
cd ..

# 4. Start both server (:3000) and client (:3001)
yarn dev

# Or start separately:
# Terminal 1: yarn server
# Terminal 2: yarn client

# Storybook (UI component library):
yarn workspace client storybook
# → http://localhost:6006
```

See [Installation](Installation.md) for the full setup, including `DB_TARGET` and email modes.

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `yarn dev` | Run server + client concurrently |
| `yarn server` | Start the server in dev mode (port 3000) |
| `yarn client` | Start the client in dev mode (port 3001) |
| `yarn build` | Build all workspaces |
| `yarn lint` | Lint all workspaces |
| `yarn typecheck` | Typecheck all workspaces |
| `yarn validate` | Lint + typecheck + gitleaks secret scan |

Full references: [Installation](Installation.md#available-scripts) and [Development](Development.md#scripts).

---

## API Base URL

```
http://localhost:3000/api/v1
```

Full endpoint reference: [API Documentation](API-Documentation.md).

---

## User Roles

1. **DENTIST** — Creates orders, manages clinic profile
2. **LAB_TECHNICIAN** — Performs work, updates order status, manages lab profile

---

## Roadmap

The 12-month product roadmap (October 2026 → September 2027) lives in [`Plans/README.md`](../Plans/README.md). Order management, i18n/RTL, file uploads, notifications, and launch are planned there.

---

## Known Limitations

- Order management API and UI are not implemented; sidebar order links currently lead to missing pages.
- The server `yarn build` fails on `tsconfig.scripts.json` (P1-13). The server source itself typechecks.
- `yarn db:seed` points to a seed file that does not exist yet.
- Rate limit counters are stored in memory (reset on restart, not shared across instances).
- The API sets the JWT in an httpOnly cookie; it is not returned in JSON responses.
- Auth state is not persisted across a full page refresh yet.

See [FAQ](FAQ.md#troubleshooting) and [Development](Development.md#known-issues) for details.

---

## License

ISC — see [`LICENSE`](../LICENSE).
