# Database

KanjoLab uses **PostgreSQL** with **Prisma ORM 7** (`@prisma/adapter-pg`). The schema lives at `server/prisma/schema.prisma`, the generated client is written to `server/src/generated/prisma/`, and the Prisma CLI gets its datasource URL from `server/prisma.config.ts`.

---

## Connection Configuration

Prisma 7 no longer puts `url` in `schema.prisma`. Instead, both the runtime client and the CLI resolve the URL at startup:

```
DB_TARGET (neon | server | laptop)
        │
        ▼
DATABASE_URL_NEON / DATABASE_URL_SERVER / DATABASE_URL_LAPTOP
        │
        └── fallback: DATABASE_URL
```

`server/src/config/databaseUrl.ts` throws a clear error if the selected target has no URL. See [Installation → Environment Variables](Installation.md#step-3-environment-variables).

The runtime health check logs the server time, PostgreSQL version, and connection host when the server starts.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o| Dentist : "dentist profile"
    User ||--o| Technician : "technician profile"
    Dentist ||--o{ Order : creates
    Technician ||--o{ Order : "is assigned"
```

---

## Enums

### `Role`

| Value | Meaning |
|-------|---------|
| `DENTIST` | Dentist account |
| `LAB_TECHNICIAN` | Dental lab technician account |

### `OrderStatus`

| Value | Meaning |
|-------|---------|
| `PENDING` | Created by dentist, technician assigned |
| `IN_PROGRESS` | Technician accepted the job and is working |
| `COMPLETED` | Technician finished the work |
| `CANCELLED` | Order was cancelled |

---

## Models

### `User` (`users`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Primary key, auto-increment |
| `email` | `String` | Unique |
| `passwordHash` | `String` | bcrypt hash |
| `role` | `Role?` | Set during profile completion |
| `isProfileComplete` | `Boolean` | Default `false` |
| `emailVerificationCode` | `String?` | 6 digits, `VarChar(6)` |
| `emailVerificationExpires` | `DateTime?` | 10-minute window |
| `isVerified` | `Boolean` | Default `false` |
| `passwordResetCode` | `String?` | 6 digits, `VarChar(6)` |
| `passwordResetExpires` | `DateTime?` | 10-minute window |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps |
| `dentist` | `Dentist?` | One-to-one relation |
| `technician` | `Technician?` | One-to-one relation |

Indexes: `emailVerificationCode`, `isVerified`.

### `Dentist` (`dentists`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Primary key |
| `userId` | `Int` | Unique, FK → `User.id`, cascade delete |
| `fullName` | `String` | |
| `phone` | `String` | |
| `clinicName` | `String` | |
| `clinicAddress` | `String?` | Optional |
| `clinicCity` | `String?` | Optional |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps |
| `orders` | `Order[]` | Orders created by this dentist |

### `Technician` (`technicians`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Primary key |
| `userId` | `Int` | Unique, FK → `User.id`, cascade delete |
| `fullName` | `String` | |
| `phone` | `String` | |
| `labName` | `String` | |
| `labAddress` | `String?` | Optional |
| `labCity` | `String?` | Optional |
| `specialties` | `String[]` | PostgreSQL string array; currently starts as `[]` and is not set through the API |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps |
| `orders` | `Order[]` | Orders assigned to this technician |

### `Order` (`orders`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Primary key |
| `dentistId` | `Int` | FK → `Dentist.id` |
| `patientName` | `String` | |
| `toothNumber` | `String?` | e.g. `"12,13"` |
| `workType` | `String` | e.g. `"Zirconia Crown"` |
| `shade` | `String?` | e.g. `"A2"`, `"BL1"` |
| `urgency` | `String` | Default `"NORMAL"` (`"URGENT"` planned) |
| `description` | `String?` | Long text |
| `technicianId` | `Int?` | FK → `Technician.id`; direct assignment |
| `status` | `OrderStatus` | Default `PENDING` |
| `price` | `Decimal?` | `Decimal(10,2)` |
| `currency` | `String` | Default `"TRY"` |
| `deadline` | `DateTime?` | |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps |

Indexes: `dentistId`, `technicianId`, `status`.

> The `Order` model exists in the database, but **no API routes or UI pages use it yet**. Order management is planned.

---

## Migrations

Eight migrations live in `server/prisma/migrations/`:

1. `init` — Initial schema
2. `update_relations_to_one_to_many` — Relation fixes
3. `add_role_to_user` — Role field on `User`
4. `fix_user_role_relation` — Role relation fix
5. `sifirdan_yabildi` — Schema rebuild
6. `user_add_email_verification_code` — Email verification fields
7. `editing_role` — Role enum/field adjustments
8. `add_token_management` — Token management fields

---

## Commands

Run these from `server/`:

| Command | Purpose |
|---------|---------|
| `yarn db:generate` | Regenerate the Prisma client |
| `yarn db:migrate` | Create/apply development migrations |
| `yarn db:migrate:prod` | Apply migrations in production (`prisma migrate deploy`) |
| `yarn db:push` | Push the schema without a migration |
| `yarn db:studio` | Open Prisma Studio on port 5555 |
| `yarn prisma migrate reset` | Drop and recreate the database, then reapply migrations |
| `yarn db:seed` | Seed the database — **currently fails** because `server/prisma/seed.ts` does not exist |

> `db:seed` is declared in `package.json` but the seed file is missing. Create `server/prisma/seed.ts` before using it.

---

## Conventions and Notes

- Import the generated client from the relative path, e.g. `../generated/prisma/index.js` (ESM requires the `.js` extension).
- Never edit files under `src/generated/prisma/` by hand.
- Password hashes are produced with **bcryptjs (10 rounds)** in `server/src/services/authService.ts` and `userService.ts`.
- Profile completion runs in a transaction: create the role-specific profile and update `User.role` / `isProfileComplete` together.
- Deleting a `User` cascades to the matching dentist/technician profile, but `Order` relations do not cascade — handle orders before deleting a profile.

---

## Related

- [Architecture](Architecture.md)
- [Installation](Installation.md)
- [API Documentation](API-Documentation.md)
- [Deployment](Deployment.md)
