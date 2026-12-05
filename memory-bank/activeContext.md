# Active Context

## Current Branch
`refactor/frontend-rewrite`

## Work Branch Log
Only **open** (unmerged) branches are tracked here (see Hard Rules). Merged rows are removed — git history is the source of truth for completed work.

No open work branches as of 2026-12-06. The dependency-refresh branches (`chore/deps-refresh`, `chore/deps-refresh-2`) were merged to `main` via PRs #86 and #93.

## GitHub Issues (All — Auto-Accept Enabled)
Issues are tracked so that when a PR/commit references one, it's automatically accepted.

### OPEN Issues
| # | Title | Labels | Created |
|---|-------|--------|---------|
| 38 | Add Frontend Testing Suite (Unit & Integration Tests) | — | 2026-05-20 |
| 33 | Build Dashboard Layout (Header, Sidebar, Responsive Layout) | — | 2026-05-20 |
| 6 | Add clinic listing and detail pages | — | 2026-05-18 |
| 5 | Build clinic creation form UI | `help wanted` | 2026-05-18 |
| 2 | إدراج صفحة من أجل إنشاء عيادات (Add clinic page) | `enhancement` | 2026-04-21 |

> #33 is partially done: Header, Sidebar, and DashboardTemplate exist; responsive breakpoints are still missing.

### CLOSED Issues
| # | Title | Labels | Created | Closed |
|---|-------|--------|---------|--------|
| 37 | Expand Atomic Design Hierarchy (Add Molecules, Organisms, Templates) | — | 2026-05-20 | 2026-12-05 |
| 36 | Add Toast Notifications (Install & Configure Sonner) | — | 2026-05-20 | 2026-12-05 |
| 35 | Implement Auth Context (React Context for Global Auth State) | — | 2026-05-20 | 2026-12-05 |
| 34 | Set Up API Client (Axios/Fetch Instance with Interceptors) | — | 2026-05-20 | 2026-12-05 |
| 32 | Add Profile Completion UI (Role Selection Screen) | — | 2026-05-20 | 2026-12-05 |
| 31 | Implement Authentication Pages (Login, Register, Email Verification, Password Reset) | — | 2026-05-20 | 2026-12-05 |
| 4 | Create backend API for clinic CRUD | — | 2026-05-18 | 2026-05-18 |
| 3 | Design database schema for clinics | — | 2026-05-18 | 2026-05-18 |

### Auto-Accept Rule
When a PR or commit references an issue number (e.g., `Closes #5`, `Fixes #31`), the linked work is automatically accepted. This memory bank serves as the source of truth for all active/open issues.

---

## PRs to `main`
- **#69** — `docs/readmes-main`: i18n READMEs (EN/TR/AR). **Merged** (`8fbad2e`).
- **#70** — `docs/plan-roadmap-to-main`: 12-month planning docs (`Plans/`). **Merged**.
- **#73** — `feat/db-target-switcher`: `DB_TARGET` switcher. **Merged** (`4c7cdf3`).
- **#86** — `chore/deps-refresh`: consolidated react/react-dom 19.3.1, dotenv ^18.0.10, typescript ^6.0.3 + root-workspace Dependabot config. **Merged** (`40aa022`).
- **#92** — security group: next 16.4.5, zod 4.6.7, sharp/body-parser/fast-uri/follow-redirects/hono/proxy-addr. **Merged** (`5fe4e2d`).
- **#93** — `chore/deps-refresh-2`: sonner ^2.0.8, @types/react ^19.3.3, date-fns ^4.4.0, eslint-plugin-n ^18.6.0, globals ^17.6.0, prettier ^3.10.1. **Merged** (`7066772`).
- **#94** — security group: `qs` 6.17.1, `cross-spawn` 7.1.2 (transitive). **Merged** (`924d337`).
- **#80** — `@antfu/eslint-config` 9 → 10 (major, `/server`): **left open**, deferred to its own branch. Not merge-ready without lint migration.

## Current Focus
Rewriting the frontend from scratch using **Atomic Design Pattern**. Old client components have been completely cleaned out. Building a systematic, scalable frontend architecture from the ground up.

In parallel, FAZ 0 (critical security hardening) is being closed: 0.4 rate limiting, 0.5 secure codes, and 0.6 JWT refresh sessions are done on both server and client. Remaining FAZ 0 items are next.

## Sync Notes
- **2026-12-05 — `main` → `refactor/frontend-rewrite` sync #3** (`e641b7e`): security transitive updates `qs` 6.17.1 and `cross-spawn` 7.1.2. Only `yarn.lock` conflicted; unified the `qs@^6.12.3/^6.14.0/^6.14.1/^6.16.1` ranges on 6.17.1. `yarn install --frozen-lockfile` and `yarn validate` pass.
- **2026-12-05 — `main` → `refactor/frontend-rewrite` sync #2** (`b60a6ac`, `--no-ff`): brought in next `^16.4.5` (security release), sonner `^2.0.8`, `@types/react ^19.3.3`, and server `date-fns ^4.4.0`, `eslint-plugin-n ^18.6.0`, `globals ^17.6.0`, `prettier ^3.10.1`. Conflicts resolved: `client/package.json` = rewrite structure with the new versions (no `eslint-config-next`), `server/package.json` = kept `express-rate-limit`, took main's bump versions, `yarn.lock` = ours + `yarn install`, next pinned to `16.4.5`, registry URLs normalized to `registry.yarnpkg.com`. Single React `19.3.1` copy. `yarn validate` passes.
- **2026-12-05 — `main` → `refactor/frontend-rewrite` sync #1** (`793da6c`, `--no-ff`): brought in react/react-dom `19.3.1`, dotenv `^18.0.10`, the root-workspace Dependabot config, and README/CI/server updates. Conflicts: `client/package.json` = ours with `^19.3.1`; `server/package.json` auto-merged; `yarn.lock` deduped to one React 19.3.1 + one scheduler 0.28 block. `yarn validate` passes.
- **2026-10-11 — `main` → `refactor/frontend-rewrite` sync** (`0b8d184`, `--no-ff`): brought CI/CD workflows (ESLint, Release Drafter, labeler), README PR #69, and server dependency bumps from main. Conflicts resolved: `client/package.json` = ours (rewrite deps), `server/package.json` = took main's `nodemailer ^10.0.14`, `yarn.lock` regenerated via `yarn install`. `yarn validate` passes.
- **Known (pre-existing, NOT from this merge):** `server` `yarn build`/`yarn test` fail on `tsc -p tsconfig.scripts.json` (`scripts/` can't find node types). Confirmed identical on `origin/main`. Server `src/` typecheck passes.

The server is fully functional — we are only focusing on the frontend.

All milestones 1-3 are complete. Auth flow, dashboard layout, profile page, and settings page are built. Next: order management.

## Recent Changes
- **Client session refresh + server `/me`** (branches `feat/server-current-user`, `feat/client-session-refresh`, 2026-12-06) — Server now exposes `GET /user/me` (select-limited to `id`, `email`, `role`, `isVerified`, `isProfileComplete`) and `verify-email` also returns `role` + `isProfileComplete`. Client `lib/api.ts` retries a 401 once after `POST /user/refresh` (single-flight promise, auth endpoints and `/user/refresh` excluded, only 401). `AuthContext` restores the session on mount via `me()`, exposes `isRestoring`, no longer marks the user logged in after register, stores the user after verify, sends `email` with resend, and clears local state in `logout` even if the request fails. `verify-email`/`resend-code` payloads now include `email`; the verification form has an email field synced from `sharedEmail`. Dashboard waits for restore before redirecting. Interceptor unit-tested (6/6: retry, single-flight, auth skip, retry-once, failed refresh, no recursion) and `next build` passes.
- **FAZ 0.6 — JWT refresh sessions** (branch `feat/jwt-refresh-sessions`, 2026-12-06) — Access token is now **15m** (`config/jwt.ts`, `utils/duration.ts`); refresh token is **30d** and stored as SHA-256 hashes in `users.validTokens` with `maxActiveSessions = 3`. Every `/user/refresh` rotates the refresh token; `/user/logout` revokes only the current hash; new `/user/logout-all` revokes every session. `sessionService.ts` is the single owner of token signing, cookies, and revocation; `clearCookie` mirrors the `setCookie` options (P0-10). `authMiddleware` rejects non-access tokens and returns **401** (not 500) for expired/invalid tokens. Unverified users now verify with `{ email, verificationCode }` and resend with `{ email }` — `softProtect` was removed and `resend-code` returns a generic message. Register/login/verify no longer expose tokens in JSON; transport is httpOnly cookies only. Applied to `DB_TARGET=server` with `prisma db push`. E2E 40/40 (expiry → 401, rotation, replay 401, refresh-as-access 401, logout/logout-all, 3-session limit, hashed tokens). `yarn validate` green.
- **FAZ 0.5 — Secure auth codes** (branch `feat/secure-auth-codes`, 2026-12-06) — Added `server/src/utils/crypto.ts`: `generateSecureCode` (`crypto.randomInt`, leading zeros kept), `hashCode` (HMAC-SHA256 with `JWT_SECRET`), `verifyCodeHash` (`timingSafeEqual`). Verification/reset codes are now stored hashed (`VARCHAR(64)`); `emailVerificationAttempts` / `passwordResetAttempts` counters lock a code after 5 wrong tries. Legacy plaintext codes are cleared. Applied to the `server` DB target via `prisma db push` (0 rows; column widen + counters + dropped `emailVerificationCode` index). E2E verified: 5 wrong → 6th correct rejected, resend/new reset code works, login with new password 200. `yarn validate` green.
- **Branch/ref cleanup** (2026-12-05) — Deleted stale local `refs/remotes/pr/{65,76,77,84,85}` and origin Dependabot branches whose PRs were closed (`client/react-dom-19.3.1`, `npm_and_yarn-86ed0ba802`, `prettier-3.10.1`). Kept only PR #80 and its branch `dependabot/npm_and_yarn/server/antfu/eslint-config-10.0.0`. `ee286b6` (PR #76 head) was never merged; its content (react 19.3.1) is already on `main` via #86.
- **Dependency maintenance** (2026-12-05) — Merged #86 (react/react-dom 19.3.1, dotenv ^18.0.10, typescript ^6.0.3, Dependabot root workspace), #92 (security group: next 16.4.5 + zod/sharp/body-parser/etc.), #93 (sonner ^2.0.8, @types/react ^19.3.3, date-fns ^4.4.0, eslint-plugin-n ^18.6.0, globals ^17.6.0, prettier ^3.10.1), and #94 (qs 6.17.1, cross-spawn 7.1.2). Closed superseded Dependabot PRs #65, #76, #77, #84, #85, #87–#91. Only #80 (`@antfu/eslint-config` 10) remains open and deferred.
- **Issue triage** (2026-12-05) — Audited all 13 GitHub issues against the code. Closed #31, #32, #34, #35, #36, #37 with evidence-based completion comments; left #33 open with a partial-progress note (Header/Sidebar/template done, responsive breakpoints missing). #38 (frontend tests) and clinic issues #2/#5/#6 remain open.
- **Wiki refresh** (branch `docs/wiki-refresh`, 2026-12-05) — Rewrote all five existing wiki pages (Home, Installation, API, User Guide, FAQ) against the current code and added five new pages: `Architecture.md`, `Database.md`, `Development.md`, `Deployment.md`, `Security.md`, plus `_Sidebar.md`. Corrected `DB_TARGET`/env docs, Node >= 20.9 requirement, yarn-only scripts, JWT cookie (not JSON) transport, rate limits/429, modal auth flow, and documented known limitations (P1-13 build, missing seed, unwired `CORS_ORIGINS`, in-memory limiter, auth state not persisted, dead order links). Root/client/server READMEs now link the new pages. English-only, consistent with the docs policy.
- **English-only project docs** (branch `chore/english-only`, 2026-12-05) — Translated all Turkish content outside `Plans/` to English: rate-limit comments/test output, memory bank, `.agent/rules`, Prisma/Plop/script comments, gitleaks description, and wiki labels/sample data. Turkish + Arabic README translations and `Plans/` remain untouched by design.
- **FAZ 0.4 — Rate Limiting** (branch `feat/rate-limiting`, 2026-12-05) — `express-rate-limit@8.7.5` + `server/src/middlewares/rateLimitMiddleware.ts`: login 5/15 min, register 3/hour, verify-email 10/15 min, resend-code 3/hour/email, forgot-password 3/hour/email, reset-password 5/15 min, global 300/15 min. `app.set("trust proxy", 1)`. `RATE_LIMIT_DISABLED` env flag (test/local). `yarn test:rate-limit` (38/38 passed) + `server/scripts/test/rateLimit.ts`. P0-4 closed.
- **Dual Remote (GitHub + Home Lab)** (2026-10-15) — `origin` now pushes to **two** remotes: GitHub (`full-stacke-project`) and the home lab Gitea (`ssh://git@git.kanjo.shop:2222/usama-kanjo/KanjoLab.git`). Added a second push URL via `git remote set-url --add --push origin ...`; fetch remains GitHub-only. First full sync pushed `main`, `refactor/frontend-rewrite`, and tags `v0.1.0`/`v0.1.1` to the lab. Lab SSH key (`~/.ssh/id_ed25519`) registered on Gitea `usama-kanjo`. See `techContext.md` → Git Remotes.
- **i18n READMEs** (branch `docs/readmes-i18n`) — Root `README.md` is now English-only with an EN/TR/AR language switcher at the very top. Turkish and Arabic translations of the root README live in `docs/README.tr.md` and `docs/README.ar.md` (RTL). Added English `client/README.md` and `server/README.md` (also with top EN/TR/AR switchers) plus their Turkish/Arabic translations in `docs/client/` and `docs/server/`. The old Turkish section was removed from the root README and moved into `docs/README.tr.md`.
- **Quality Gate + Git Discipline** (branch `feat/validate-quality-gate` → merged with `--no-ff`) — Added `yarn validate` (ESLint + TypeScript typecheck for client & server + gitleaks history scan) and `yarn validate:build`. Added `typecheck` script to client. Added `.husky/pre-push` running `yarn validate`. Established new hard rules: branch-per-change, one-commit-per-step, `--no-ff` merges, and memory-bank branch tracking. Also earlier on the frontend branch: hardened `.gitignore` against credential leaks (`0173337`) and added gitleaks scanning via husky pre-commit + CI (`639b621`).
- **ESLint `import/prefer-default-export` Disabled** (`60aa07e`) — Turned off `import/prefer-default-export` rule. Converted entire codebase to consistent **named exports only** convention: all hooks, lib/api, authService, and barrel files now use named exports. Updated 17 importing files. ESLint now passes with 0 errors, 0 warnings. TypeScript strict mode fully satisfied.
- **useForm Hook + onChange Validation** (`d402491`) — Built professional `useForm` hook (state + debounced onChange + touched state + onSubmit validation). Created `useDebounce` generic hook. All 6 auth forms refactored to use `getFieldProps` + `handleSubmit` pattern. Zod validation rules synced with server (password min 8, phone regex, email notEmpty, English messages).
- **Zod Validation Integration** (`1e3b801`) — Replaced all manual inline validation in 6 auth forms with centralized Zod schemas. Created `lib/schemas/` with reusable schemas and `formatZodErrors` helper.
- **Vercel React Best Practices Applied** (`feae766`) — 22 files optimized with `useCallback`, `useMemo`, memo, early returns, event handler refs, and other Vercel performance patterns
- **Storybook Runtime Errors Fixed** (`0dc5646`) — Fixed broken stories (Input, Card, Modal) and added missing stories (DashboardHome, Header, AuthTemplate, DashboardTemplate)
- **Self-Contained Modal Auth Forms** (`9e3ed40`) — Refactored each auth form to be an independent modal with its own `open`/`onClose` props, removing the single-modal approach with step management. Each form now pops up as its own modal.
- **Emoji → SVG Icon Component** (`c76b293`, `af5118d`) — Replaced emoji icons with the new SVG `Icon` component in Sidebar, ProfileCompletionForm, and DashboardHome
- **COMPLETE DESIGN SYSTEM OVERHAUL** — Premium Dental Lab aesthetic
  - Colors: Cold blue → Warm gold/terracotta/cream palette
  - Typography: Inter → Lalezar (display/Arabic) + Fraunces (serif/English) + Sora (body)
  - CSS: Added geometric diamond pattern overlay + noise texture
  - Warm-toned shadows, gold focus rings, refined transitions
- **All 7 atom components redesigned** with new aesthetic:
  - **Button**: Gold gradient primary, terracotta secondary, shimmer animation, bounce transition, refined hover/active states
  - **Badge**: Warm semantic colors, uppercase label style
  - **Input**: Gold focus glow, warmer backgrounds, larger border radius
  - **Label**: Uppercase letter-spacing, warm typography
  - **Spinner**: Default gold color
  - **Typography**: Lalezar for h1/h2, Fraunces for h3-h5, Sora uppercase for h6/body
  - **Icon**: Works with warm palette via currentColor
- **Card molecule**: Updated gold hover border
- **7 new molecule components** created with Premium Dental Lab aesthetic:
  - **Avatar**: Image + initials fallback, 4 sizes (sm/md/lg/xl), gold border
  - **Toast**: Success/error/warning/info, slide-in animation, auto-dismiss, close button
  - **Modal**: Overlay + backdrop-filter blur, scale-in animation, sm/md/lg, ESC close
  - **Tabs**: Horizontal tab list, gold active indicator, disabled tab support
  - **Dropdown**: Custom select with options list, click-outside-to-close, gold focus
  - **Checkbox/Radio**: Styled control, gold checked state, label + error support
  - **Toggle**: iOS-style switch, sm/md sizes, bounce animation
- **Barrel export**: Updated `components/index.ts` with all new molecules
- **Plop template**: Fixed `index.ts.hbs` to include named exports
- **Design Tokens** (spacing.ts): Added half-step tokens (2.5, 3.5), warm shadows, bounce transition, gold shadow
- **COMPLETE AUTH INFRASTRUCTURE BUILT**:
  - Axios + Sonner installation
  - API client (`lib/api.ts`) — base URL + interceptors
  - Auth service (`services/authService.ts`) — all endpoint wrappers
  - AuthContext (`context/AuthContext.tsx`) — global auth state
  - `useAuth` + `useAuthModal` hooks
- **ALL ORGANISM COMPONENTS CREATED** (10 total):
  - **AuthModal** — Orchestrator that renders each auth form as a self-contained modal popup (login/register/verify/forgot-password/reset-password)
  - **LoginForm, RegisterForm, EmailVerificationForm** — Auth modal forms
  - **ForgotPasswordForm, ResetPasswordForm** — Password reset flow (inside modal)
  - **Header** — Logo + "Sign In" button / user menu
  - **ProfileCompletionForm** — Role selection (Dentist/Technician) + conditional fields
  - **Sidebar** — Role-based navigation (Dentist: orders/new order, Technician: orders)
  - **DashboardHome** — Stats overview
- **TEMPLATES**: AuthTemplate (landing page), DashboardTemplate (sidebar+header+content)
- **PAGES**: Root page (`/`) → AuthTemplate, Dashboard (`/dashboard`) → auto profile check
- **ROOT LAYOUT**: AuthProvider + Toaster at global level
- Previous changes (Plop, Storybook, etc.) still in place

## Hard Rules
- **Package Manager: yarn ONLY** — Never use npm. All installs, scripts, and workspace commands use yarn.
- **Branch Scope Discipline** — When a branch is created for a specific task (e.g., `refactor/frontend-rewrite`), ONLY work on that scope. Never touch unrelated code (e.g., backend while on a frontend branch). This prevents merge conflicts.
- **Branch Per Change** — Every new piece of work (feature, fix, chore) gets its OWN branch, created from the current base branch (e.g., `feat/validate-quality-gate` from `refactor/frontend-rewrite`). Never mix unrelated work on one branch.
- **Small Changes Exception** — Tiny, non-behavioral changes (memory-bank updates, doc/typo fixes, one-line config tweaks) do NOT need their own branch. Commit them directly to the current branch. A branch is only required when the work changes code behavior or spans multiple steps.
- **One Commit Per Step** — Each logical step of a task is its own commit with a clear Conventional Commit message. No giant commits bundling many steps, no half-done WIP commits.
- **No-Fast-Forward Merges** — When a task branch is finished, merge it back with `git merge --no-ff` so a visible merge commit records the integration. Never fast-forward a completed branch into its base.
- **Record OPEN Branches Only** — Only open (unmerged) branches are tracked in the memory bank (branch name, scope, status). When a branch is merged, its row is removed. Completed work lives in git history; the log must reflect current state, not grow unbounded.
- **Professional Code Quality** — "It works" is not enough. Code must be readable, maintainable, and professional. Standards are non-negotiable.
- **Discussion-First Approach** — Every change is discussed first. No silent coding. Every decision has a rationale. If an approach compromises code quality, alternatives are presented and debated.
- **No Silent Commits** — Every commit must have a clear purpose and scope. Meaningless messages like "WIP", "fix", "update" are prohibited.
- **Named Exports Only** — All files use named exports (`export function X` / `export const X`). Barrel (`index.ts`) files re-export as named (`export { X } from "./X"`). Consumers always use `import { X } from "@/barrel"`. No `export default` anywhere. This ensures consistent import syntax across the entire codebase.

## Active Decisions
- **Atomic Design Pattern**: `atoms/` → `molecules/` → `organisms/` → `templates/` → `pages/` hierarchy
- **Each component in its own folder**: `ComponentName/index.tsx` + `ComponentName.module.css`
- **CSS Modules** for styling
- **Design Tokens** for consistent design language
- **Server API is unchanged** — client is built to match existing endpoints
- **AuthContext** for global auth state (Context API)
- **Custom hooks** for logic/UI separation (useAuth, useForm)
- **Storybook** for component development and documentation
- **Plop** for code scaffolding to enforce consistency
- **zod** for client-side form validation
- **@antfu/eslint-config** for code quality (`import/prefer-default-export` disabled — all exports named)
- **Future: i18n** — Arabic + English UI support
- **Future: WebSocket** — Socket.IO for real-time notifications
- **Future: Global State Management** — beyond simple Context API
- **Versioning & release tagging (ADR-013):** SemVer annotated tags (`vX.Y.Z`) on `main` at every phase close + month-end ritual, via Release Drafter notes. Next version after the rewrite: `v0.2.0` (`v0.1.0`/`v0.1.1` are pre-rewrite, on old history).

## Known Issues (Repo & CI)
- **Historical secret in git history:** `gitleaks` flags a JWT in `server/scripts/token.txt` at commit `62534bf` (file removed later in `67361d5`). Present on `main`'s history; `gitleaks` on the rewrite branch currently reports no leaks, but any `main`-based branch fails `yarn validate` at the gitleaks step. Recommend rotating that JWT and (optionally) scrubbing history before making the repo public.
- **Gitea remote unreachable (2026-12-05):** pushes to the home-lab remote fail with `Network is unreachable` / timeout after GitHub succeeds. GitHub is the working source of truth; retry the lab later.
- **Client lint is broken on `main` (pre-existing):** `eslint 10` vs `eslint-plugin-react 7.x` bundled by `eslint-config-next 16.3.6`. The `Lint Check` workflow is `disabled_manually`; the rewrite branch drops `eslint-config-next` and lints cleanly.

## Known Issues (Backend)
- Rate limit store is in-memory: counters reset on server restart and are not shared across multiple instances (Redis store needed for production).
- `yarn build` / `yarn test` `tsc -p tsconfig.scripts.json` cannot find node types (P1-13, pre-existing).
- Server `src/` is working; rate limiting (FAZ 0.4), secure code hashing (FAZ 0.5), and refresh sessions (FAZ 0.6) are in place.
- **DB targets / migration drift (2026-12-06):** `server/.env` now points `DB_TARGET=server`, but `DB_TARGET=neon` still holds the old schema (7 legacy users, `name`/`password`/`roleId`, `docter`/`laboratory` tables) and does not match the current code. The current schema lives on `DB_TARGET=server` (`192.168.1.58:5543/mydatabase`, empty). Neither DB has the repo's Prisma migration history applied (`server` was created via `prisma db push`), so FAZ 0.5 and 0.6 were applied with `db push`. Do **not** run `prisma migrate deploy` against these DBs without baselining first.
- **Client contract pending for FAZ 0.6:** `client/src/services/authService.ts` still sends only `verificationCode` to `/verify-email` and no body to `/resend-code`; it must send `email`. The client auto-refresh interceptor and session restore are a separate client branch.

## Known Issues (Frontend — To Be Resolved in This Branch)
1. ~~Old `authService.ts` endpoints did not match the server — to be rewritten from scratch~~ ✅ Resolved
2. ~~`rigister` typo — to be fixed in atomic design rewrite~~ ✅ Resolved
3. ~~Broken icon imports — resolved with new Icon atom~~ ✅ Resolved
4. ~~Missing auth guard — added with AuthContext + protected routes~~ ✅ Resolved
5. Emoji usage in some components should be replaced with SVG Icon component — ongoing
6. Storybook stories for all organisms and templates — mostly done, verify coverage
7. Order management frontend does not exist yet — future task
8. Some legacy components still use `export default` despite the named-exports rule
9. Turkish leftovers in UI strings (`DashboardHome` "Rol"/"Durum", `LoginForm` placeholder "ornek@email.com")

## Next Steps
- [x] FAZ 0.6 — short-lived JWT (15m) + refresh token + `/user/refresh` + `/user/logout-all` + `sessionService` (branch `feat/jwt-refresh-sessions`).
- [ ] Client: update `verify-email`/`resend-code` payloads to include `email`, add the auto-refresh interceptor and session restore (separate client branch).
- [ ] Remaining FAZ 0 security items.
- [x] FAZ 0.5 — secure code generation, hashing and 5-attempt lockout (branch `feat/secure-auth-codes`).
- [ ] Optionally migrate `@antfu/eslint-config` to v10 on a dedicated branch (PR #80) — requires lint autofix + rule triage.
- [ ] Rotate the historical JWT exposed in `server/scripts/token.txt` (commit `62534bf`).
- [ ] Order management frontend (Milestone 4) — list/create/detail pages.
- [x] Plop generator templates created (atom, molecule, organism)
- [x] Atomic Design folder structure created
- [x] Design tokens system created (colors, spacing, typography)
- [x] All atom components (Button, Badge, Input, Label, Icon, Spinner, Typography)
- [x] All molecule components (FormField, PasswordInput, Card, Avatar, Toast, Modal, Tabs, Dropdown, Checkbox, Toggle)
- [x] Axios + Sonner installation
- [x] API client layer + auth service (lib/api.ts + services/authService.ts)
- [x] AuthContext + useAuth hook + useAuthModal hook
- [x] All organism components (AuthModal, LoginForm, RegisterForm, EmailVerificationForm, ForgotPasswordForm, ResetPasswordForm, Header, ProfileCompletionForm, Sidebar, DashboardHome)
- [x] Templates (AuthTemplate, DashboardTemplate)
- [x] Self-contained modal auth flow (each form is its own modal)
- [x] Root page (/) → AuthTemplate + AuthModal
- [x] Dashboard page (/dashboard) → ProfileCompletion modal if isProfileComplete=false
- [x] Vercel React best practices applied across all components
- [x] Storybook stories for all atoms, molecules, organisms, templates
- [x] Emoji → SVG Icon migration (Sidebar, ProfileCompletionForm, DashboardHome)
- [x] Zod validation integration (lib/schemas/) — centralized schemas for all auth forms
- [x] UI translation — Turkish → English across all components
- [x] Dashboard Profile page — view/edit with role-based fields
- [x] Dashboard Settings page — change password form
- [x] AuthService extended — getProfile, updateProfile methods added
- [ ] Global state management (future)
- [ ] WebSocket notifications (frontend + backend) (future)
- [ ] i18n — Arabic + English UI support (future)
