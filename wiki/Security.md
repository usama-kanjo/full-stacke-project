# Security

This page summarizes how KanjoLab handles authentication, secrets, and abuse prevention, and lists the current security limitations.

For **reporting a vulnerability**, follow [`SECURITY.md`](../SECURITY.md) — do not open a public issue.

---

## Password Storage

- Passwords are hashed with **bcryptjs**, 10 salt rounds, in `server/src/services/authService.ts` and `userService.ts`.
- Plain-text passwords are never stored or logged.
- Password rules: minimum 8 characters, at least one uppercase letter, at least one number.
- Changing the password requires the current password and rejects reusing the same password.

---

## Authentication Tokens

| Property | Value |
|----------|-------|
| Format | JWT signed with `JWT_SECRET` |
| Transport | `httpOnly` cookie named `token` |
| `SameSite` | `Lax` |
| `Secure` | Enabled when `NODE_ENV=production` |
| Lifetime (JWT) | `JWT_EXPIRES_IN` — default `90d`; example env uses `15m` |
| Lifetime (cookie) | `JWT_COOKIE_EXPIRES` — days, default `90` |
| Domain | `COOKIE_DOMAIN`, only applied in production |
| Logout | Cookie cleared |

Because the cookie is `httpOnly`, client JavaScript cannot read the token. The Axios client uses `withCredentials: true`.

The auth middleware accepts an `Authorization: Bearer <token>` header as a fallback, but register/login **do not return the token in JSON**. To use Bearer auth, extract it from the `Set-Cookie` response header.

### Unverified accounts

- Login returns `403` until the email is verified.
- `protect` rejects unverified users on protected routes.
- `softProtect` attaches the user without blocking, and is used by `verify-email` and `resend-code`.

### Refresh tokens

`JWT_REFRESH_EXPIRES_IN` exists in `.env.example` but there is **no refresh-token flow implemented**. When the access token expires, the user must log in again.

---

## Verification and Reset Codes

| Code | Length | Validity | Storage |
|------|--------|----------|---------|
| Email verification | 6 digits | 10 minutes | `User.emailVerificationCode` + `emailVerificationExpires` |
| Password reset | 6 digits | 10 minutes | `User.passwordResetCode` + `passwordResetExpires` |

- Codes are generated with `Math.random()` in `emailService.generateVerificationCode`.
- `forgot-password` responds the same way for unknown emails to avoid account enumeration.
- Guessing is limited by rate limits (see below).

---

## Rate Limiting

Implemented with `express-rate-limit` in `server/src/middlewares/rateLimitMiddleware.ts`. Exceeding a limit returns `429 Too Many Requests`.

| Scope | Limit | Window | Key |
|-------|-------|--------|-----|
| Global `/api/v1` | 300 | 15 min | IP |
| Login | 5 | 15 min | IP |
| Register | 3 | 1 hour | IP |
| Verify email | 10 | 15 min | IP |
| Reset password | 5 | 15 min | IP |
| Forgot password | 3 | 1 hour | Email |
| Resend code | 3 | 1 hour | Authenticated email |

- `standardHeaders: "draft-7"` adds `RateLimit-*` headers; legacy headers are disabled.
- `app.set("trust proxy", 1)` makes the limiter key on the real client IP behind one proxy.
- `RATE_LIMIT_DISABLED=true` disables every limiter. **Local tests only — never production.**

Full details: [API Documentation → Rate Limiting](API-Documentation.md#rate-limiting).

---

## Input Validation

Validation happens on both sides:

- **Client:** zod schemas in `client/src/lib/schemas/` and form-level checks.
- **Server:** `express-validator` chains in `server/src/validators/`, enforced by `validatorMiddleware`.

`validatorMiddleware` joins all messages into a single `400` response:

```json
{
  "status": "fail",
  "message": "Email is required. Password must be at least 8 characters"
}
```

Passwords are required on login but only their presence is checked; complexity is enforced on register, reset, and change-password.

---

## Error Responses

`globalError` hides stack traces in production:

- **Development:** `status`, `error` object, `message`, `stack`
- **Production:** `status`, `message`

Keep `NODE_ENV=production` in deployed environments so internal details are not leaked.

---

## Secret Scanning and Quality Gate

- **gitleaks** rules live in `.gitleaks.toml`, with known false positives in `.gitleaksignore`.
- husky hooks:
  - `pre-commit` → `gitleaks git --staged`
  - `pre-push` → `yarn validate`
- `yarn validate` runs ESLint, TypeScript checks, and a full-history gitleaks scan.
- GitHub Actions run ESLint and gitleaks on pushes and pull requests.

Never commit `.env` files or real credentials. `server/.env` and `client/.env.local` are git-ignored.

---

## Current Security Limitations

| Area | Limitation | Mitigation |
|------|------------|------------|
| Rate-limit store | In-memory; resets on restart and is not shared across instances | Use a shared store (Redis) for multi-instance deployments |
| Refresh tokens | Not implemented; `JWT_REFRESH_EXPIRES_IN` is unused | Log in again after token expiry |
| CORS | `CORS_ORIGINS` is not wired; origin is hardcoded | Update `allowedOrigins` before deploying |
| CSRF | No anti-CSRF token; relies on `SameSite=Lax` and JSON requests | Consider CSRF tokens if you add cross-site form posts |
| Security headers | No Helmet or equivalent headers | Add Helmet/security headers at the proxy or app |
| Brute force | Mitigated only by rate limiting, no account lockout | Consider lockout/backoff for repeated failures |
| Auth persistence | Client keeps the user only in memory; refresh logs out | Add a `/me` endpoint and rehydrate from the cookie |
| Verification codes | 6 digits generated with `Math.random()` | Consider `crypto.randomInt` and hashed storage |
| Logging | No structured audit log of auth events | Add audit logging before launch |

---

## Production Checklist (Security)

- [ ] `NODE_ENV=production`
- [ ] Strong `JWT_SECRET` and safe `JWT_EXPIRES_IN`
- [ ] `Secure` cookies over HTTPS with the correct `COOKIE_DOMAIN`
- [ ] Rate limiting enabled (`RATE_LIMIT_DISABLED` unset/false)
- [ ] CORS allow-list restricted to the real client origin
- [ ] `server/.env` and `client/.env.local` excluded from version control
- [ ] `yarn validate` passes before merging
- [ ] Dependencies reviewed (`yarn outdated`, Dependabot alerts)
- [ ] Database backups and least-privilege database credentials
- [ ] Error responses do not leak stack traces

---

## Related

- [`SECURITY.md`](../SECURITY.md) — vulnerability reporting policy
- [API Documentation → Rate Limiting](API-Documentation.md#rate-limiting)
- [Deployment](Deployment.md)
- [Development](Development.md)
