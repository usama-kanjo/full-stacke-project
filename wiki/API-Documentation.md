# API Documentation

**Base URL:** `http://localhost:3000/api/v1`

All endpoints return JSON. Authentication is handled with an **httpOnly `token` cookie** set by the server; the API also accepts an `Authorization: Bearer <token>` header if you supply the token yourself. The JSON body of the register/login response **does not include the token** — read it from the `Set-Cookie` header (or use the cookie directly).

---

## Table of Contents

- [Conventions](#conventions)
  - [Rate Limiting](#rate-limiting)
  - [Error Format](#error-format)
- [Authentication](#authentication)
  - [1. Register](#1-register)
  - [2. Login](#2-login)
  - [3. Verify Email](#3-verify-email)
  - [4. Resend Verification Code](#4-resend-verification-code)
  - [5. Logout](#5-logout)
  - [6. Forgot Password](#6-forgot-password)
  - [7. Reset Password](#7-reset-password)
- [User](#user)
  - [8. Complete Profile](#8-complete-profile)
  - [9. Change Password](#9-change-password)
- [Dentist](#dentist)
  - [10. Get Dentist Profile](#10-get-dentist-profile)
  - [11. Update Dentist Profile](#11-update-dentist-profile)
- [Technician](#technician)
  - [12. Get Technician Profile](#12-get-technician-profile)
  - [13. Update Technician Profile](#13-update-technician-profile)
- [Authentication Flow Summary](#authentication-flow-summary)
- [Planned Endpoints (Not Implemented)](#planned-endpoints-not-implemented)
- [HTTP Status Codes](#http-status-codes)
- [Quick Test with curl](#quick-test-with-curl)

---

## Conventions

- Request bodies use `Content-Type: application/json`.
- All routes are prefixed with `/api/v1`.
- Success responses use `{ "status": "success", "message": "...", "data": ... }`. Some endpoints omit `data`.
- Passwords must be **at least 8 characters**. Registration, password reset, and change-password also require at least **one uppercase letter** and **one number**. Login enforces the 8-character minimum but not the complexity rules; the current-password field only checks presence.
- Access tokens are set in the `token` cookie with `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- `JWT_EXPIRES_IN` controls token lifetime (default `90d`; the example `.env` uses `15m`). `JWT_COOKIE_EXPIRES` controls cookie lifetime in days.

### Rate Limiting

Every route under `/api/v1` is rate limited. A blocked request returns **`429 Too Many Requests`** with:

```json
{
  "status": "fail",
  "message": "Too many requests. Please try again later."
}
```

| Scope | Limit | Window | Key |
|-------|-------|--------|-----|
| Global API | 300 requests | 15 min | IP |
| `POST /user/login` | 5 requests | 15 min | IP |
| `POST /user/register` | 3 requests | 1 hour | IP |
| `POST /user/verify-email` | 10 requests | 15 min | IP |
| `POST /user/reset-password` | 5 requests | 15 min | IP |
| `POST /user/forgot-password` | 3 requests | 1 hour | Email |
| `POST /user/resend-code` | 3 requests | 1 hour | Authenticated user email |

- Standard draft-7 `RateLimit-*` response headers are included.
- Setting `RATE_LIMIT_DISABLED=true` disables all limits (local tests only).
- The store is in-memory: counters reset on restart and are not shared between instances.

### Error Format

Errors thrown by the application use the same envelope.

**Development**

```json
{
  "status": "fail",
  "error": {
    "statusCode": 400,
    "status": "fail",
    "isOperational": true
  },
  "message": "Error description",
  "stack": "Error stack trace..."
}
```

**Production**

```json
{
  "status": "fail",
  "message": "Error description"
}
```

Validation errors are joined into a single message, for example:

```json
{
  "status": "fail",
  "message": "Email is required. Password must be at least 8 characters"
}
```

---

## Authentication

All auth endpoints are under `/api/v1/user`.

### 1. Register

**`POST /api/v1/user/register`**

Creates a user, generates a 6-digit verification code (valid for **10 minutes**), sends it by email or logs it to the console, and sets the `token` cookie.

#### Request Body

```json
{
  "email": "dentist@example.com",
  "password": "Password1"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `email` | string | Required, valid email |
| `password` | string | Min 8 chars, at least one uppercase letter and one number |

#### Success Response (201)

```json
{
  "status": "success",
  "message": "Registration successful! Please check your email for the 6-digit verification code.",
  "data": {
    "user": {
      "id": 1,
      "email": "dentist@example.com",
      "role": null,
      "isProfileComplete": false,
      "isVerified": false,
      "createdAt": "2025-05-17T10:00:00.000Z",
      "updatedAt": "2025-05-17T10:00:00.000Z"
    }
  }
}
```

> The examples show the main fields. The serialized user object also carries the remaining `User` columns (timestamps, code-expiry fields, reset-code fields) with `passwordHash` and `emailVerificationCode` removed. Treat the response as internal data, not a stable public contract.

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | User already exists with this email |
| `400` | Email is required / Please enter a valid email address |
| `400` | Password must be at least 8 characters / must contain uppercase letter / must contain a number |
| `429` | Too many requests. Please try again later. |

---

### 2. Login

**`POST /api/v1/user/login`**

Authenticates a verified user and sets the `token` cookie.

#### Request Body

```json
{
  "email": "dentist@example.com",
  "password": "Password1"
}
```

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "dentist@example.com",
      "role": null,
      "isProfileComplete": false,
      "isVerified": true,
      "createdAt": "2025-05-17T10:00:00.000Z",
      "updatedAt": "2025-05-17T10:00:00.000Z"
    }
  }
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Please provide email and password |
| `401` | Incorrect email or password |
| `403` | Please verify your email address before logging in |
| `429` | Too many requests. Please try again later. |

---

### 3. Verify Email

**`POST /api/v1/user/verify-email`**

Verifies the email with the 6-digit code sent during registration. Uses `softProtect`: the request must carry the JWT cookie issued at registration. A **new token cookie** is issued with `isVerified: true`.

#### Request Body

```json
{
  "verificationCode": "483291"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `verificationCode` | string | 6-digit code. It is not run through `express-validator`; the service compares it as a string and returns `400` on mismatch. |

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Email verified successfully",
  "data": {
    "user": {
      "id": 1,
      "email": "dentist@example.com",
      "isVerified": true
    }
  }
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Invalid verification code |
| `400` | Verification code has expired |
| `400` | Email already verified |
| `401` | You are not logged in! Please log in to get access. |
| `404` | User not found |
| `429` | Too many requests. Please try again later. |
| `500` | Invalid/expired token on a `softProtect` route (known issue — see [Development → Known Issues](Development.md#known-issues)) |

---

### 4. Resend Verification Code

**`POST /api/v1/user/resend-code`**

Generates and sends a new 6-digit verification code. Uses `softProtect` (JWT cookie required). Rate limited to **3 requests/hour per authenticated email**.

#### Request Body

None.

#### Success Response (200)

```json
{
  "status": "success",
  "message": "New verification code sent to your email"
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Email already verified |
| `401` | You are not logged in! Please log in to get access. |
| `404` | User not found |
| `429` | Too many requests. Please try again later. |
| `500` | Invalid/expired token on a `softProtect` route (known issue — see [Development → Known Issues](Development.md#known-issues)) |

---

### 5. Logout

**`POST /api/v1/user/logout`**

Clears the `token` cookie. Requires authentication (`protect`).

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Logged out successfully"
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `401` | You are not logged in! Please log in to get access. |
| `403` | Please verify your email address to activate your account. |

---

### 6. Forgot Password

**`POST /api/v1/user/forgot-password`**

Sends a 6-digit reset code (valid for **10 minutes**). To prevent email enumeration, an unknown email still returns a success message. Rate limited to **3 requests/hour per email**.

#### Request Body

```json
{
  "email": "dentist@example.com"
}
```

#### Success Response (200)

```json
{
  "status": "success",
  "message": "If the email exists, a reset code will be sent"
}
```

If the account exists and is verified, the actual message is:

```json
{
  "status": "success",
  "message": "Password reset code sent to your email"
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Please verify your email first |
| `429` | Too many requests. Please try again later. |

---

### 7. Reset Password

**`POST /api/v1/user/reset-password`**

Resets the password using the 6-digit code sent by email.

#### Request Body

```json
{
  "email": "dentist@example.com",
  "code": "583902",
  "newPassword": "NewPass123"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `email` | string | Required, valid email |
| `code` | string | Required, exactly 6 characters |
| `newPassword` | string | Required, min 8 chars, at least one uppercase letter and one number |

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Password reset successful. You can now login with your new password."
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Invalid reset request |
| `400` | Invalid reset code |
| `400` | Reset code has expired. Please request a new one. |
| `429` | Too many requests. Please try again later. |

---

## User

### 8. Complete Profile

**`POST /api/v1/user/complete-profile`**

Assigns a role (`DENTIST` or `LAB_TECHNICIAN`) and creates the matching profile in a single transaction. Requires authentication and a verified email.

- The role is **permanent** — it cannot be changed after completion.
- `specialties` is **not accepted** by this endpoint; a technician profile starts with `specialties: []`.

#### Request Body (Dentist)

```json
{
  "role": "DENTIST",
  "fullName": "Dr. Sarah Mitchell",
  "phone": "+15550123456",
  "clinicName": "Mitchell Family Dentistry",
  "clinicAddress": "123 Main St, Springfield",
  "clinicCity": "Springfield"
}
```

#### Request Body (Lab Technician)

```json
{
  "role": "LAB_TECHNICIAN",
  "fullName": "John Smith",
  "phone": "+15550123457",
  "labName": "Smith Dental Laboratory",
  "labAddress": "15 Industrial Park, Austin",
  "labCity": "Austin"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `role` | string | Yes | `DENTIST` or `LAB_TECHNICIAN` |
| `fullName` | string | Yes | Min 2 characters |
| `phone` | string | Yes | Digits, spaces, `+`, `-`, `(`, `)` only |
| `clinicName` | string | Yes if `DENTIST` | — |
| `clinicAddress` | string | No | — |
| `clinicCity` | string | No | — |
| `labName` | string | Yes if `LAB_TECHNICIAN` | — |
| `labAddress` | string | No | — |
| `labCity` | string | No | — |

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Profile completed successfully",
  "data": {
    "role": "DENTIST",
    "profile": {
      "id": 1,
      "userId": 1,
      "fullName": "Dr. Sarah Mitchell",
      "phone": "+15550123456",
      "clinicName": "Mitchell Family Dentistry",
      "clinicAddress": "123 Main St, Springfield",
      "clinicCity": "Springfield",
      "createdAt": "2025-05-17T10:05:00.000Z",
      "updatedAt": "2025-05-17T10:05:00.000Z"
    }
  }
}
```

For a technician, `profile` contains `labName`, `labAddress`, `labCity`, and `specialties: []`.

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | Profile is already complete |
| `400` | Please verify your email first |
| `400` | Role is required / Role must be DENTIST or LAB_TECHNICIAN |
| `400` | Full name is required / must be at least 2 characters |
| `400` | Phone is required / Please enter a valid phone number |
| `400` | Clinic name is required for Dentist / Lab name is required for Technician |
| `401` | You are not logged in! Please log in to get access. |
| `403` | Please verify your email address to activate your account. |
| `404` | User not found |

---

### 9. Change Password

**`PUT /api/v1/user/change-password`**

Changes the password for the authenticated user.

#### Request Body

```json
{
  "currentPassword": "Password1",
  "newPassword": "NewPassword2"
}
```

| Field | Type | Rules |
|-------|------|-------|
| `currentPassword` | string | Required |
| `newPassword` | string | Required, min 8 chars, at least one uppercase letter and one number |

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Password changed successfully"
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `400` | New password must be at least 8 characters / must contain uppercase letter / must contain a number |
| `400` | New password must be different from current password |
| `401` | Current password is incorrect |
| `401` | You are not logged in! Please log in to get access. |
| `404` | User not found |

---

## Dentist

All dentist endpoints require authentication. They are under `/api/v1/dentist` and use the `protect` middleware only — there is no role guard middleware. A user without a dentist profile (for example, a technician) receives `404 Dentist profile not found`.

### 10. Get Dentist Profile

**`GET /api/v1/dentist/profile`**

Returns the authenticated user's dentist profile with selected user fields.

#### Success Response (200)

```json
{
  "status": "success",
  "data": {
    "id": 1,
    "userId": 1,
    "fullName": "Dr. Sarah Mitchell",
    "phone": "+15550123456",
    "clinicName": "Mitchell Family Dentistry",
    "clinicAddress": "123 Main St, Springfield",
    "clinicCity": "Springfield",
    "createdAt": "2025-05-17T10:05:00.000Z",
    "updatedAt": "2025-05-17T10:05:00.000Z",
    "user": {
      "id": 1,
      "email": "dentist@example.com",
      "role": "DENTIST",
      "isVerified": true,
      "isProfileComplete": true,
      "createdAt": "2025-05-17T10:00:00.000Z",
      "updatedAt": "2025-05-17T10:05:00.000Z"
    }
  }
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `401` | You are not logged in! Please log in to get access. |
| `403` | Please verify your email address to activate your account. |
| `404` | Dentist profile not found |

---

### 11. Update Dentist Profile

**`PUT /api/v1/dentist/profile`**

Updates the authenticated dentist's profile. All fields are optional.

#### Request Body

```json
{
  "fullName": "Dr. Sarah Mitchell Updated",
  "phone": "+15550123459",
  "clinicName": "Mitchell Dental Clinic",
  "clinicAddress": "456 Oak Ave, Springfield",
  "clinicCity": "Springfield"
}
```

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Profile updated successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "fullName": "Dr. Sarah Mitchell Updated",
    "phone": "+15550123459",
    "clinicName": "Mitchell Dental Clinic",
    "clinicAddress": "456 Oak Ave, Springfield",
    "clinicCity": "Springfield",
    "createdAt": "2025-05-17T10:05:00.000Z",
    "updatedAt": "2025-05-17T10:10:00.000Z"
  }
}
```

> Implementation detail: empty strings are ignored for `fullName`, `phone`, and `clinicName`, while `clinicAddress` and `clinicCity` accept empty strings (to clear them).

#### Error Responses

| Status | Message |
|--------|---------|
| `401` | You are not logged in! Please log in to get access. |
| `404` | Dentist profile not found |

---

## Technician

All technician endpoints require authentication. They are under `/api/v1/technician` and follow the same role behavior as dentist endpoints: a user without a technician profile receives `404 Technician profile not found`.

### 12. Get Technician Profile

**`GET /api/v1/technician/profile`**

#### Success Response (200)

```json
{
  "status": "success",
  "data": {
    "id": 1,
    "userId": 2,
    "fullName": "John Smith",
    "phone": "+15550123457",
    "labName": "Smith Dental Laboratory",
    "labAddress": "15 Industrial Park, Austin",
    "labCity": "Austin",
    "specialties": [],
    "createdAt": "2025-05-17T10:06:00.000Z",
    "updatedAt": "2025-05-17T10:06:00.000Z",
    "user": {
      "id": 2,
      "email": "technician@example.com",
      "role": "LAB_TECHNICIAN",
      "isVerified": true,
      "isProfileComplete": true,
      "createdAt": "2025-05-17T10:02:00.000Z",
      "updatedAt": "2025-05-17T10:06:00.000Z"
    }
  }
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `401` | You are not logged in! Please log in to get access. |
| `403` | Please verify your email address to activate your account. |
| `404` | Technician profile not found |

---

### 13. Update Technician Profile

**`PUT /api/v1/technician/profile`**

Updates the authenticated technician's profile. All fields are optional. `specialties` is not part of the update payload.

#### Request Body

```json
{
  "fullName": "John Smith Updated",
  "phone": "+15550123458",
  "labName": "Smith Premium Dental Lab",
  "labAddress": "88 New Industrial Site, Austin",
  "labCity": "Austin"
}
```

#### Success Response (200)

```json
{
  "status": "success",
  "message": "Profile updated successfully",
  "data": {
    "id": 1,
    "userId": 2,
    "fullName": "John Smith Updated",
    "phone": "+15550123458",
    "labName": "Smith Premium Dental Lab",
    "labAddress": "88 New Industrial Site, Austin",
    "labCity": "Austin",
    "specialties": [],
    "createdAt": "2025-05-17T10:06:00.000Z",
    "updatedAt": "2025-05-17T10:12:00.000Z"
  }
}
```

#### Error Responses

| Status | Message |
|--------|---------|
| `401` | You are not logged in! Please log in to get access. |
| `404` | Technician profile not found |

---

## Authentication Flow Summary

```
                    REGISTER
                        │
                        ▼
            ┌───────────────────────┐
            │  Email Verification   │ ← 6-digit code via email/console
            │  POST /user/verify-email
            └───────────┬───────────┘
                        │
                        ▼
            ┌───────────────────────┐
            │  Complete Profile     │
            │  POST /user/complete-profile
            │  (DENTIST or LAB_TECHNICIAN)
            └───────────┬───────────┘
                        │
                        ▼
                  ┌───────────┐
                  │ DASHBOARD │
                  └───────────┘
```

Password reset is independent of the verification flow:

```
POST /user/forgot-password  →  6-digit code by email
POST /user/reset-password   →  email + code + newPassword
```

---

## Planned Endpoints (Not Implemented)

There are **no order routes** yet. The `Order` model and `OrderStatus` enum exist in the database, but the following are still to be built:

| Planned area | Examples |
|--------------|----------|
| Dentist orders | Create, list, update, cancel orders |
| Technician orders | List assigned orders, accept, update status |
| Order detail | Fetch a single order with patient/work details |
| File uploads | Attachments for orders (planned Phase 4) |

Until these exist, the dashboard sidebar links to `/dashboard/orders` and `/dashboard/orders/new` have no corresponding pages.

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created (registration) |
| `400` | Bad Request (validation error, invalid input) |
| `401` | Unauthorized (missing/invalid credentials) |
| `403` | Forbidden (email not verified) |
| `404` | Not Found (route, user, or profile not found) |
| `429` | Too Many Requests (rate limit exceeded) |
| `500` | Internal Server Error |

---

## Quick Test with curl

Registration and login set an httpOnly cookie. Use a cookie jar to keep it:

```bash
# Register (sets cookies.txt)
curl -i -c cookies.txt -X POST http://localhost:3000/api/v1/user/register \
  -H "Content-Type: application/json" \
  -d '{"email":"dentist@example.com","password":"Password1"}'

# Verify email (uses the cookie from registration)
curl -i -b cookies.txt -X POST http://localhost:3000/api/v1/user/verify-email \
  -H "Content-Type: application/json" \
  -d '{"verificationCode":"123456"}'

# Complete profile
curl -i -b cookies.txt -X POST http://localhost:3000/api/v1/user/complete-profile \
  -H "Content-Type: application/json" \
  -d '{"role":"DENTIST","fullName":"Dr. Sarah Mitchell","phone":"+15550123456","clinicName":"Mitchell Family Dentistry"}'

# Get the dentist profile
curl -i -b cookies.txt http://localhost:3000/api/v1/dentist/profile

# Logout
curl -i -b cookies.txt -X POST http://localhost:3000/api/v1/user/logout
```

In `SEND_MSG_METHOD=OFFLINE` mode, the verification code is printed to the server console (in development it is also labelled `Verification code:`).

**Bearer usage:** the API does not return the token in JSON. Copy the `token` cookie value from `cookies.txt` and send it manually:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/v1/dentist/profile
```
