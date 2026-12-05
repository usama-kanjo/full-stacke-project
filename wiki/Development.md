# Development

This page covers day-to-day development: scripts, quality gates, CI, git workflow, and known issues.

---

## Setup

See [Installation](Installation.md) for prerequisites, environment variables, and database setup. The short version:

```bash
yarn install
cp server/.env.example server/.env
echo "NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1" > client/.env.local
cd server && yarn db:migrate && cd ..
yarn dev
```

---

## Scripts

The full script reference lives in [Installation → Available Scripts](Installation.md#available-scripts). The most-used commands:

| Command | Purpose |
|---------|---------|
| `yarn dev` | Server + client together |
| `yarn server` / `yarn client` | One side only |
| `yarn lint` | ESLint across workspaces |
| `yarn typecheck` | TypeScript across workspaces |
| `yarn validate` | Lint + typecheck + gitleaks |
| `yarn validate:build` | Validate then build (blocked by P1-13) |
| `yarn workspace client storybook` | Storybook on port 6006 |
| `yarn workspace client plop:atom` | Scaffold a component |

> yarn only. Never use npm or npx for project commands.

---

## Quality Gate

`yarn validate` runs:

1. `yarn lint` — `@antfu/eslint-config` in both workspaces
2. `yarn typecheck` — `tsc --noEmit` in both workspaces
3. `gitleaks git --no-banner --redact` — full-history secret scan

It is wired into husky:

| Hook | Runs |
|------|------|
| `pre-commit` | gitleaks secret scan |
| `pre-push` | `yarn validate` |

gitleaks must be installed locally. GitHub Actions also run ESLint and gitleaks.

> `validate:build` is intentionally not recommended until the server build issue (P1-13) is fixed.

---

## CI Workflows

| Workflow | File | Trigger | Purpose |
|----------|------|---------|---------|
| Lint Check | `.github/workflows/eslint.yml` | Push to `main`/`develop`, PRs to `main` | `yarn lint` |
| Security - gitleaks | `.github/workflows/gitleaks.yml` | Push to `main`/`refactor/frontend-rewrite`, PRs | Full-history secret scan |
| Labeler | `.github/workflows/label.yml` | PRs | Apply path-based labels |
| Release Drafter | `.github/workflows/release-drafter.yml` | Push to `main` | Draft release notes |
| OpenCode | `.github/workflows/opencode.yml` | Issue comments | Agent integration |

Dependabot is configured in `.github/dependabot.yml`.

---

## Git Workflow

The project follows a strict, discussion-first workflow:

- **yarn only** — all installs, scripts, and workspace commands use yarn.
- **Branch per change** — every feature, fix, or chore gets its own branch from the current base branch.
- **Small changes exception** — memory-bank updates, typo/doc fixes, and one-line config tweaks may go directly on the current branch.
- **One commit per step** — each logical step is a separate Conventional Commit; no WIP or vague messages.
- **No fast-forward merges** — completed branches merge with `git merge --no-ff`.
- **Record open branches only** — the memory bank tracks unmerged branches; merged rows are removed.
- **Discussion first** — significant changes are discussed before implementation.

### Commit message format

Use Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `perf:`, `security:`.

Examples:

```
docs(wiki): refresh installation and API references
feat(client): add order list page
fix(server): wire CORS_ORIGINS env variable
```

---

## Component Workflow

### Scaffolding with Plop

From the repository root:

```bash
yarn workspace client plop:atom
yarn workspace client plop:molecule
yarn workspace client plop:organism
yarn workspace client plop:page
```

Or run `yarn plop` inside `client/`.

Generated components follow `components/<layer>/Name/` with `Name.tsx`, `Name.module.css`, `Name.stories.tsx`, and `index.ts`.

### Storybook

```bash
yarn workspace client storybook
# → http://localhost:6006
```

Add or update a story for every new component.

### Conventions

- CSS Modules + design tokens (no hardcoded colors/spacing).
- Named exports are the intended convention (some legacy files still have default exports).
- Forms use `useForm` + zod schemas in `lib/schemas/`.
- API calls go through `services/authService.ts`; components do not call Axios directly.
- Auth state comes from `useAuth()`, never from a manual cookie read.
- Server errors become toasts (Sonner) or inline field errors.

---

## Testing

### API test suite

```bash
cd server
yarn test
```

> **Known issue:** `yarn test` runs `tsc && node dist/scripts/test/index.js`. The first `tsc` compiles `src/`; the test scripts are compiled by `tsconfig.scripts.json`, which currently fails. Until P1-13 is fixed, `yarn test` does not produce the expected build output.

### Rate-limit acceptance tests

```bash
# Terminal 1 — fresh server with limits enabled
cd server
RATE_LIMIT_DISABLED=false yarn dev

# Terminal 2
cd server
yarn test:rate-limit
```

The suite covers 38 checks. Restart the server before rerunning because the limiter store is in-memory.

### Manual API checks

Use curl, Postman, or the examples in [API Documentation](API-Documentation.md#quick-test-with-curl).

---

## Known Issues

| ID | Area | Issue | Workaround |
|----|------|-------|------------|
| P1-13 | Server build | `tsc -p tsconfig.scripts.json` cannot find Node types for `scripts/` | Use `yarn typecheck` or `cd server && yarn tsc` |
| — | Seed | `yarn db:seed` points to missing `server/prisma/seed.ts` | Create the seed file |
| — | CORS | `CORS_ORIGINS` env var is not wired; origin is hardcoded to `http://localhost:3001` | Edit `allowedOrigins` in `server/src/index.ts` |
| — | Client port | `client` dev script does not pin `-p 3001`; it relies on Next falling back when 3000 is busy | Run `yarn workspace client dev -p 3001` |
| — | Auth persistence | Auth state is in memory; a full refresh loses the user | Log in again; persistence is planned |
| — | Orders | No order API or UI; sidebar order links 404 | Wait for order management |
| — | Validation | Settings form checks 6 characters; server requires 8 + uppercase + number | Follow the server rules |
| — | Rate limit store | In-memory; resets on restart and is not shared across instances | Use a single instance or add Redis |
| — | Responses | JWT is cookie-only; JSON responses do not include the token | Read `Set-Cookie` |
| — | Validation | Dentist/technician `PUT /profile` routes have no express-validator chain | Add validators before launch |
| — | Validation | `POST /user/verify-email` has no validator; the service compares the raw value | Add a 6-digit validator |
| — | Auth | `softProtect` continues without a user when the token is invalid; `verify-email`/`resend-code` then dereference `req.user` and return `500` | Reject invalid tokens with `401` in `softProtect` |
| — | Start script | `server`'s `start` script invokes `npm run build` even though the repository is yarn-only | Use `yarn build` manually or fix the script |
| — | Unused env vars | `JWT_REFRESH_EXPIRES_IN`, `S3_*`, `SENTRY_DSN` are reserved | Ignore until the relevant phase |
| — | Unused dependencies | `date-fns`, `slugify` are installed but unused in server source | Remove in a cleanup task |
| — | UI remnants | `DashboardHome` has Turkish labels (`Rol`, `Durum`); login placeholder is `ornek@email.com` | Cleanup task |
| — | Exports | Named-exports-only rule is not fully applied; several components still default-export | Cleanup task |

---

## Related

- [Installation](Installation.md)
- [Architecture](Architecture.md)
- [Database](Database.md)
- [API Documentation](API-Documentation.md)
- [Deployment](Deployment.md)
- [Security](Security.md)
