# Progress

## Branch: `refactor/frontend-rewrite`

## GitHub Issues Mapping
Each milestone item maps to a GitHub issue for auto-accept:

| Issue | Title | Status in Repo |
|-------|-------|----------------|
| #2 | Clinic creation page | OPEN |
| #5 | Build clinic creation form UI | OPEN |
| #6 | Add clinic listing and detail pages | OPEN |
| #31 | Implement Authentication Pages | CLOSED (2026-12-05) |
| #32 | Add Profile Completion UI | CLOSED (2026-12-05) |
| #33 | Build Dashboard Layout | PARTIAL — layout done, responsive pending |
| #34 | Set Up API Client | CLOSED (2026-12-05) |
| #35 | Implement Auth Context | CLOSED (2026-12-05) |
| #36 | Add Toast Notifications | CLOSED (2026-12-05) |
| #37 | Expand Atomic Design Hierarchy | CLOSED (2026-12-05) |
| #38 | Add Frontend Testing Suite | OPEN |

---

## What Works
### Backend (Server — Fully Working, Not Touched)
- [x] Express 5 server with TypeScript (ESM)
- [x] Prisma ORM (PostgreSQL, 8 migrations)
- [x] User registration + bcrypt hashing
- [x] Email verification (6-digit code, ONLINE/OFFLINE)
- [x] Resend verification code
- [x] JWT access token (15m, httpOnly cookie + Bearer fallback)
- [x] Refresh tokens (30d, SHA-256 hashed in DB, rotation, max 3 sessions)
- [x] `/user/refresh`, `/user/logout` (revokes current), `/user/logout-all`
- [x] Email-based verification/resend (`email` + code, no token needed)
- [x] `GET /user/me` — session restore payload (role, verification, profile flags)
- [x] Login/Logout
- [x] Forgot/Reset password (6-digit code)
- [x] Change password (authenticated)
- [x] Profile completion (Dentist/Technician via Prisma transaction)
- [x] Dentist profile CRUD
- [x] Technician profile CRUD
- [x] Input validation (express-validator)
- [x] Centralized error handling (dev/prod)
- [x] CORS configuration
- [x] Rate limiting — 7 rules (login/register/verify/resend/forgot/reset + global), `express-rate-limit`
- [x] Rate limit acceptance tests (`yarn test:rate-limit`, 38/38)
- [x] Secure auth codes — `crypto.randomInt`, HMAC-SHA256 hashes, 5-attempt lockout (FAZ 0.5)
- [x] Refresh sessions — access 15m / refresh 30d hashed, rotation, logout-all, 3-session limit (FAZ 0.6)
- [x] Custom test scripts

### Frontend (Client — Being Written From Scratch)
- [x] Next.js 16 App Router setup (clean)
- [x] Multi-language READMEs (`docs/readmes-i18n`) — EN root README + TR/AR in `docs/`, client & server READMEs + translations
- [x] `.storybook` configuration — all stories fixed and verified
- [x] **Plop** code generator with `.hbs` templates
- [x] **Design Tokens** system (colors, spacing, typography) — **Premium Dental Lab palette**
- [x] **@antfu/eslint-config** linting setup
- [x] **zod** client-side validation library
- [x] **Button** atom — Gold gradient/terracotta variants, shimmer animation, bounce transitions
- [x] **Badge** atom — Warm semantic colors, uppercase
- [x] **Input** atom — Gold focus glow, warm bg
- [x] **Label** atom — Uppercase, warm tones
- [x] **Icon** atom — Clean SVG, palette-aware
- [x] **Spinner** atom — Default gold
- [x] **Typography** atom — Lalezar + Fraunces + Sora
- [x] **Card** molecule — Gold hover border
- [x] **FormField** molecule
- [x] **PasswordInput** molecule
- [x] **Avatar** molecule component
- [x] **Toast/Alert** molecule component
- [x] **Modal/Dialog** molecule component
- [x] **Tabs** molecule component
- [x] **Dropdown** molecule component
- [x] **Checkbox/Radio** molecule component
- [x] **Toggle** molecule component
- [x] Axios + Sonner (installed)
- [x] API client + auth service (lib/api.ts + services/authService.ts)
- [x] Automatic session refresh — 401 → `/user/refresh` → retry, single-flight (client)
- [x] Session restore on load — `GET /user/me` + `isRestoring` guard
- [x] Email-based verification/resend payloads (`email` + code)
- [x] AuthContext + useAuth hook + useAuthModal hook
- [x] **AuthModal** organism — Each auth form is a self-contained modal popup
- [x] **LoginForm**, **RegisterForm**, **EmailVerificationForm** organisms
- [x] **ForgotPasswordForm**, **ResetPasswordForm** organisms
- [x] **Header** organism — Logo + Sign In button / user menu
- [x] **ProfileCompletionForm** organism — Role selection, conditional fields
- [x] **Sidebar** organism — Role-based navigation menu
- [x] **DashboardHome** organism — Dashboard overview (emoji → SVG Icon)
- [x] **AuthTemplate** — Landing page layout
- [x] **DashboardTemplate** — Sidebar + Header + content layout
- [x] Self-contained modal auth flow (each form opens as own modal)
- [x] Dashboard page (/dashboard) — Profile completion check on mount
- [x] **Vercel React best practices** applied across all 22+ components
- [x] **Storybook** runtime errors fixed, missing stories added
- [x] **Emoji → SVG Icon** migration (Sidebar, ProfileCompletionForm, DashboardHome)
- [x] **Zod validation schemas** in `lib/schemas/` — centralized form validation
- [x] **UI Translation** — Turkish → English across all components
- [x] **DashboardProfile** organism — view/edit profile with role-based fields
- [x] **DashboardSettings** organism — change password form
- [x] **Profile page** (`/dashboard/profile`) — fetches role-specific profile
- [x] **Settings page** (`/dashboard/settings`) — change password with validation
- [ ] Global state management (future)
- [ ] WebSocket notifications (frontend + backend) (future)
- [ ] i18n — Arabic + English UI support (future)

### Database (Schema — Fully Working)
- [x] User model
- [x] Dentist model
- [x] Technician model
- [x] Order model (with OrderStatus enum)
- [x] All indexes and relations

## Dependency Maintenance
- [x] Consolidated Dependabot refresh #86 — react/react-dom `19.3.1`, dotenv `^18.0.10`, server typescript `^6.0.3`, root-workspace Dependabot config
- [x] Security group #92 — next `16.4.5` (+ zod/sharp/body-parser/fast-uri/follow-redirects/hono/proxy-addr)
- [x] Consolidated Dependabot refresh #93 — sonner `^2.0.8`, @types/react `^19.3.3`, date-fns `^4.4.0`, eslint-plugin-n `^18.6.0`, globals `^17.6.0`, prettier `^3.10.1`
- [x] Security group #94 — `qs` 6.17.1, `cross-spawn` 7.1.2 (transitive)
- [x] Closed superseded PRs #65, #76, #77, #84, #85, #87–#91
- [ ] #80 — `@antfu/eslint-config` 9 → 10 (major; deferred to a dedicated branch)
- [ ] Rotate the historical JWT in `server/scripts/token.txt` (commit `62534bf`)
- [x] Sync `main` → `refactor/frontend-rewrite` after the refreshes (`793da6c`, `b60a6ac`, `e641b7e`); `yarn validate` green

## Milestones

### Milestone 1: Foundation (Atomic Structure)
- [x] Folder structure created
- [x] Design tokens system
- [x] Plop generator
- [x] All atom components + Storybook stories
- [x] Core molecule components (FormField, PasswordInput, Card)
- [x] Additional molecule components (Avatar, Toast/Alert, Modal/Dialog, Tabs, Dropdown, Checkbox/Radio, Toggle)

### Milestone 2: Auth Flow (Self-Contained Modal Popups)
- [x] AuthModal — renders each auth form as independent modal
- [x] LoginForm, RegisterForm, EmailVerificationForm (self-contained modals)
- [x] ForgotPasswordForm, ResetPasswordForm (self-contained modals)
- [x] AuthContext with global state
- [x] Axios interceptor + error handling
- [x] Profile completion check on dashboard mount
- [x] API client + auth service layer
- [x] Zod schemas created in `lib/schemas/` — all forms use centralized validation
- [x] Vercel React best practices applied
- [x] Storybook stories fixed for all components

### Milestone 3: Dashboard
- [x] Dashboard layout (Header + Sidebar)
- [x] Dashboard home page
- [x] Dashboard profile (view/edit with role-based fields)
- [x] Dashboard settings (change password)

### Milestone 4: Order Management (Future)
- [ ] Order list, create, detail pages
- [ ] Role-based routing

### Milestone 5: Global State Management
- [ ] Evaluate state management approach (Context API / Zustand / Redux)
- [ ] Implement global state layer

### Milestone 6: WebSocket Notifications
- [ ] Backend WebSocket setup (Socket.IO)
- [ ] Frontend WebSocket integration
- [ ] Real-time notification system

### Milestone 7: i18n (Arabic + English)
- [ ] i18n library setup (next-intl / react-i18next)
- [ ] English translations
- [ ] Arabic translations
- [ ] RTL layout support

## Code Quality Audit
- [ ] No `any` types remain in frontend code
- [ ] All components follow single responsibility principle
- [ ] All handlers are wrapped in useCallback
- [ ] All expensive computations use useMemo
- [ ] All components use early return pattern
- [ ] All API errors show toast notifications
- [ ] All form validation uses centralized zod schemas
- [x] `wiki/` refresh — all five pages rewritten + Architecture, Database, Development, Deployment, Security, `_Sidebar` added (branch `docs/wiki-refresh`)
- [x] Named exports only convention — all exports are named, no `export default` *(partially true: legacy auth components still default-export)*
- [ ] All CSS uses design tokens (no hardcoded values)
- [ ] Storybook stories exist for every component

## Known Issues
- Backend: Rate limit store is in-memory (counters reset on restart, Redis needed for multiple instances). `yarn build`/`yarn test` `scripts/` node types (P1-13, pre-existing).
- Backend: `DB_TARGET=neon` points to an old schema (7 legacy users); the current schema is on `DB_TARGET=server` (`192.168.1.58`, empty; `.env` now targets `server`). Migration history is not applied on either DB (`server` was built with `prisma db push`) — FAZ 0.5 and 0.6 were applied with `db push`; baseline before any `migrate deploy`.
- Frontend: the refresh interceptor is per-tab (no cross-tab lock yet); two tabs refreshing at the same time can race the rotation. A `BroadcastChannel`/`storage` lock is a future improvement.
- Frontend: Storybook mocks must include `isRestoring` in `AuthContext` values (updated in all six stories).
- Repo: `gitleaks` flags a historical JWT in `server/scripts/token.txt` (commit `62534bf`, file removed later). Rotate the token and consider history scrubbing.
- Infra: home-lab Gitea remote was unreachable on 2026-12-05; GitHub pushes work.
- Frontend: Auth flow, dashboard, profile, and settings pages complete. Next up: order management, global state, WebSocket, i18n.
- **Code quality baseline**: Above checklist must be satisfied before considering any milestone "complete".
