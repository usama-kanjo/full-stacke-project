# Architecture

This page describes how the KanjoLab monorepo is organized and how a request flows through the system.

---

## High-Level Overview

```
┌──────────────────────────────────┐       ┌──────────────────────────────┐
│   Next.js Client (localhost:3001)│ ───→  │   Express.js Server          │
│                                  │       │   (localhost:3000)           │
│   App Router pages               │       │                              │
│   Atomic Design components       │       │  Rate limiter                │
│   AuthContext + hooks            │       │  → Routes → Controllers      │
│   Axios service layer            │       │  → Services → Prisma         │
└──────────────────────────────────┘       └──────────┬───────────────────┘
                                                      │
                                                      ▼
                                              ┌────────────────┐
                                              │   PostgreSQL   │
                                              └────────────────┘
```

The repository is a **yarn workspaces monorepo** with two packages:

| Package | Path | Role |
|---------|------|------|
| `client` | `client/` | Next.js App Router frontend |
| `server` | `server/` | Express API, auth, database access |

---

## Client Architecture

### Atomic Design

```
client/src/
├── app/                 # App Router routes (thin pages)
│   ├── layout.tsx       # AuthProvider + Sonner Toaster
│   ├── page.tsx         # "/" → AuthTemplate
│   └── dashboard/       # Dashboard pages
├── components/
│   ├── atoms/           # Button, Badge, Input, Label, Icon, Spinner, Typography
│   ├── molecules/       # FormField, PasswordInput, Card, Avatar, Modal, Toast, Tabs, Dropdown, Checkbox, Toggle
│   ├── organisms/       # AuthModal, forms, Header, Sidebar, Dashboard sections
│   ├── templates/       # AuthTemplate, DashboardTemplate
│   └── index.ts         # Barrel exports
├── context/             # AuthContext (user state + auth actions)
├── hooks/               # useAuth, useAuthModal, useForm, useDebounce
├── lib/                 # Axios instance + zod schemas
├── services/            # authService (endpoint wrappers)
├── tokens/              # Design tokens (colors, spacing, typography, z-index)
├── types/               # Global TypeScript declarations
└── assets/              # Fonts and static assets
```

### Component conventions

- One folder per component: `ComponentName/ComponentName.tsx`, `ComponentName.module.css`, `ComponentName.stories.tsx`, `index.ts`.
- **CSS Modules** for component-scoped styling.
- **Design tokens** instead of hardcoded colors/spacing.
- **Named exports** are the intended convention; some files still carry a default export from earlier refactors.
- **Props are typed**; no `any` in new code.

### State and data flow

```
Page → Template → Organism → Hook → Service (Axios) → API
                              ↕
                         AuthContext
```

- `AuthContext` holds the authenticated user and exposes `login`, `register`, `verifyEmail`, `resendCode`, `logout`, `setUser`.
- `authService` wraps every API endpoint; `lib/api.ts` creates the Axios instance with `withCredentials: true`.
- Forms use `useForm` for state, debounced field validation, touched state, and zod schema validation.
- Server errors are converted to `Error` objects by the Axios interceptor and surfaced with Sonner toasts or inline field errors.

### Auth flow

1. Register/login set the httpOnly `token` cookie.
2. `AuthContext` stores the returned user in memory.
3. `/dashboard` redirects to `/` if no user is in context.
4. If `isProfileComplete` is false, the profile completion modal opens on the dashboard.
5. Protected API calls rely on the cookie; the client does not store the JWT.

### Routing

| Route | Content |
|-------|---------|
| `/` | Landing page (`AuthTemplate`) with login/register modal |
| `/dashboard` | Dashboard home + conditional profile completion modal |
| `/dashboard/profile` | Role-specific profile view/edit |
| `/dashboard/settings` | Change password |
| `/dashboard/orders`, `/dashboard/orders/new` | **Not implemented** (sidebar placeholders) |

---

## Server Architecture

```
server/src/
├── config/          # Prisma client, database URL resolver, JWT config
├── controllers/     # Thin request handlers
├── generated/       # Generated Prisma client
├── middlewares/     # auth, error, validation, rate limiting
├── routes/v1/       # user, dentist, technician routes
├── services/        # business logic (auth, user, profiles, email)
├── types/           # Express type augmentation (req.user)
├── utils/           # ApiError
├── validators/      # express-validator chains
└── index.ts         # App entry point
```

### Middleware order

1. `express.json()`, CORS, `cookie-parser`, URL-encoded parser
2. `generalLimiter` on `/api/v1`
3. Route-specific rate limiters and validators
4. `softProtect` (verification/resend) or `protect` (authenticated routes)
5. Controllers → services → Prisma
6. `globalError` for consistent error responses
7. 404 fallback for unknown routes

### CORS

The server currently allows a single hardcoded origin in `server/src/index.ts`:

```ts
const allowedOrigins = ["http://localhost:3001"];
```

`CORS_ORIGINS` is defined in `.env.example` but is **not read by the code yet**. Production deployments must update the hardcoded list or wire the variable.

### Authentication

- JWT signed with `JWT_SECRET`; expiry from `JWT_EXPIRES_IN` (default `90d`).
- Token delivered as an `httpOnly` cookie (`SameSite=Lax`, `Secure` in production).
- `protect` rejects missing/invalid tokens and unverified users.
- `softProtect` requires a token (it returns `401` if none is present), attaches the user when the token is valid, and otherwise continues without a user; used by `verify-email` and `resend-code`. An invalid/expired token is not rejected gracefully on those routes (currently surfaces as a `500`).
- The middleware accepts `Authorization: Bearer <token>` as a fallback if the token is supplied manually.

### Rate limiting

`express-rate-limit` protects the API with a global limiter plus per-route limiters. See [API Documentation → Rate Limiting](API-Documentation.md#rate-limiting).

### Error handling

- Services throw `ApiError(message, statusCode)`.
- `globalError` formats errors differently in development (stack + error object) and production (status + message).
- `validatorMiddleware` joins express-validator messages into a single 400 response.

---

## Database Access

- Prisma 7 with `@prisma/adapter-pg`.
- The client is generated into `server/src/generated/prisma/` and imported with a `.js` extension (ESM).
- `server/src/config/databaseUrl.ts` selects the URL from `DB_TARGET` and falls back to `DATABASE_URL`.
- `prisma.config.ts` gives the Prisma CLI the same dynamic URL.

See [Database](Database.md).

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Atomic Design | Predictable, reusable UI hierarchy |
| CSS Modules | Component-scoped styles without runtime CSS-in-JS |
| Design tokens | Consistent visual language and easy theming |
| Context API for auth | Simple global state; no extra state library yet |
| Server-side validation with express-validator | Defense in depth beyond client zod schemas |
| httpOnly JWT cookie | Mitigates XSS token theft |
| Direct order assignment | Simpler than a bidding marketplace |
| Prisma | Type-safe schema, migrations, and generated client |

---

## Planned Architecture Additions

- **Order management** — API routes, controllers, services, validators, and client pages.
- **i18n / RTL** — Arabic + English UI, likely `next-intl`.
- **Real-time notifications** — Socket.IO on both client and server.
- **Global state management** — evaluate Context API vs Zustand/Redux as the app grows.
- **Shared rate-limit store** — Redis for multi-instance deployments.
- **File storage** — S3-compatible storage for order attachments.

---

## Related

- [Home](Home.md)
- [Database](Database.md)
- [API Documentation](API-Documentation.md)
- [Development](Development.md)
- [Deployment](Deployment.md)
