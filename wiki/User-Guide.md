# User Guide

This guide explains how to use KanjoLab from end to end.

> **Status:** The auth flow, dashboard, profile, and settings pages are complete. **Order management is not implemented yet** — the Orders and New Order sidebar links currently lead to pages that do not exist. See [Known Limitations](FAQ.md#troubleshooting).

---

## Getting Started

### 1. Create an Account

1. Open **http://localhost:3001**.
2. Click **Log In** in the header.
3. In the modal, click **Don't have an account? Register**.
4. Enter your **email** and a **password**:
   - At least 8 characters
   - At least one uppercase letter
   - At least one number
5. Click the register button.

After registration, the same modal switches to the **email verification** step. The account is created but not yet usable until it is verified.

### 2. Verify Your Email

A 6-digit code is sent to your email (valid for **10 minutes**).

- **OFFLINE mode** (`SEND_MSG_METHOD=OFFLINE`): the code is printed to the server console.
- **ONLINE mode**: check your inbox and spam folder.

Enter the code in the modal and submit. If the code expired, click the resend button. Resending is limited to **3 requests per hour** for the account.

> The modal keeps the JWT cookie from registration, so verification works without logging in again.

### 3. Complete Your Profile

After verification, the modal closes and you are redirected to the dashboard. If your profile is incomplete, the **profile completion modal** opens automatically. The role you choose is permanent.

#### If you are a Dentist

| Field | Required | Description |
|-------|----------|-------------|
| Role | Yes | Select **Dentist** |
| Full Name | Yes | Your name and surname |
| Phone | Yes | Digits, spaces, `+`, `-`, `(`, `)` only |
| Clinic Name | Yes | Your clinic's name |
| Clinic Address | No | Clinic street address |
| Clinic City | No | City where your clinic is located |

#### If you are a Lab Technician

| Field | Required | Description |
|-------|----------|-------------|
| Role | Yes | Select **Lab Technician** |
| Full Name | Yes | Your name and surname |
| Phone | Yes | Digits, spaces, `+`, `-`, `(`, `)` only |
| Lab Name | Yes | Your laboratory's name |
| Lab Address | No | Lab street address |
| Lab City | No | City where your lab is located |

Submitting the form creates the role-specific profile and marks your account as complete.

### 4. Log In

Once your profile is complete, use **Log In** with your email and password. The JWT is stored in an **httpOnly cookie**, so the browser sends it automatically.

> **Session note:** the client keeps the authenticated user in React state. A hard page refresh currently clears that state and sends you back to the landing page, even though the cookie is still valid. Signing in again restores the session. Cookie-based session persistence is a known limitation.

### 5. Log Out

Click **Log Out** in the header. This clears the cookie and returns you to the landing page.

---

## Dashboard

After login you land on `/dashboard`.

### Dashboard Home

The home page shows an overview card with your **role** (Dentist or Lab Technician) and a status indicator. Order statistics will be added with order management.

### Navigation

| Menu Item | Description | Status |
|-----------|-------------|--------|
| **Dashboard** | Main overview page | ✅ Available |
| **Orders** | Order list | ⏳ Not implemented (404) |
| **New Order** | Create an order (dentist only) | ⏳ Not implemented (404) |
| **Profile** | View and edit your profile | ✅ Available |
| **Settings** | Change your password | ✅ Available |

Dentists see Orders and New Order; technicians see Orders only. Both links are placeholders until order management ships.

---

## Managing Your Profile

### View Profile

Go to **Profile** in the sidebar. The page loads your user details and role-specific fields (clinic info for dentists, lab info for technicians).

### Edit Profile

Update any of the following and save:

- Full name
- Phone number
- Clinic/Lab name
- Clinic/Lab address
- Clinic/Lab city

Changes are saved through the dentist or technician profile endpoint. An error toast appears if the request fails.

---

## Password Management

### Change Password

To change your password while logged in:

1. Go to **Settings** in the dashboard.
2. Enter your **current password**.
3. Enter your **new password** and confirm it.
4. Submit the form.

The server requires the new password to be **at least 8 characters** and to contain **at least one uppercase letter and one number**. It must also differ from the current password.

> The Settings form currently performs a shorter client-side check (6 characters). If the server rejects the password, the error is shown on the page — follow the server rules above.

### Forgot Password

If you cannot log in:

1. Open the login modal and click **Forgot password**.
2. Enter your email address.
3. Check your email (or the server console in OFFLINE mode) for a 6-digit reset code.
4. Enter the code and your new password in the next modal step.
5. Log in with the new password.

Reset codes expire after **10 minutes**. Requests are limited to **3 per hour per email address**.

---

## Rate Limits

Authentication endpoints are protected against brute force:

| Action | Limit |
|--------|-------|
| Login | 5 attempts / 15 minutes / IP |
| Register | 3 accounts / hour / IP |
| Verify email | 10 attempts / 15 minutes / IP |
| Resend verification code | 3 requests / hour / account |
| Forgot password | 3 requests / hour / email |
| Reset password | 5 attempts / 15 minutes / IP |

If you see **“Too many requests. Please try again later.”**, wait for the window to pass. Restarting the server clears the in-memory counters during development.

---

## User Flow Diagram

```
                    ┌─────────────┐
                    │  Home Page  │
                    │  (Log In)   │
                    └──────┬──────┘
                           │  Register
                    ┌──────▼──────┐
                    │  Register   │
                    │ Email+Pass  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────────┐
                    │  Verify Email   │ ← 6-digit code
                    │  (same modal)   │
                    └──────┬──────────┘
                           │
                    ┌──────▼──────────────┐
                    │  Complete Profile   │
                    │  (modal on          │
                    │   /dashboard)       │
                    └──────┬──────────────┘
                           │
                    ┌──────▼──────┐
                    │  Dashboard  │
                    └─────────────┘
```

Password reset happens separately from the login modal:

```
Log In → Forgot password → email + code + new password → Log In
```

---

## Development Tips

### Storybook (UI Component Library)

Browse and test every component in isolation:

```bash
yarn workspace client storybook
# → http://localhost:6006
```

### Code Generation (Plop)

From the repository root, use the workspace prefix:

```bash
yarn workspace client plop:atom      # New atom
yarn workspace client plop:molecule  # New molecule
yarn workspace client plop:organism  # New organism
yarn workspace client plop:page      # New App Router page
```

Or run `yarn plop` inside `client/` for the interactive menu.

### OFFLINE Email Mode

Start the server with:

```bash
yarn workspace server dev:offline
```

The 6-digit code is printed to the terminal running the server. In development the server also logs a label such as:

```
New user registered: dentist@example.com
Verification code: 483291
```

Password reset codes are logged similarly:

```
Password reset requested: dentist@example.com
Reset code: 748302
```

### Prisma Studio

```bash
cd server
yarn db:studio
```

Opens a database browser at `http://localhost:5555`.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Cannot register | Password needs 8+ characters, an uppercase letter, and a number |
| Verification code not received | Use `SEND_MSG_METHOD=OFFLINE` and check the server console |
| Code expired | Click the resend button (max 3/hour) |
| Login fails | Verify your email first; check for a 403 response |
| Profile completion fails | Verify your email before completing the profile |
| Profile completion modal reappears | The account still has `isProfileComplete: false`; check the server response |
| Orders page is missing | Order management is not implemented yet |
| 401 errors | The cookie expired or was cleared — log in again |
| 429 errors | Rate limit hit — wait or restart the dev server |
| Dashboard redirects to `/` after refresh | Auth state is in memory only; log in again |
