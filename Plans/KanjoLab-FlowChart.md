[]()# KanjoLab — Flow Chart

> **Project:** KanjoLab dental lab order management. **Branch:** `refactor/frontend-rewrite`.
> **Kaynak:** proje taranarak üretildi; mevcut hiçbir dosya değiştirilmedi, bu yeni dosya eklendi.
> **Format:** Mermaid (GitHub/Obsidian render eder). Senin Excalidraw dosyan (`Plans/Flow Chart.md`) dokunulmadı.

**Katman özeti:** `Next.js client :3001 → Express API :3000 (/api/v1) → controller → service → Prisma → PostgreSQL`, yan kanallar `emailService → Gmail SMTP / OFFLINE console`. Auth: JWT **httpOnly cookie** (`withCredentials`) + `protect` / `softProtect`.

---

## 1) Kullanıcı / Auth akışı

```mermaid
flowchart TD
    start([Başla]) --> landing["/ AuthTemplate / KanjoLab Web App"]
    landing -->|Sign In| login["LoginForm.tsx<br/>POST /user/login"]
    landing -->|Register| reg["RegisterForm.tsx<br/>POST /user/register"]
    reg --> verify["EmailVerificationForm.tsx<br/>POST /user/verify-email<br/>(+ POST /user/resend-code)"]
    verify --> login
    landing -.->|Forgot password| forgot["ForgotPasswordForm.tsx<br/>POST /user/forgot-password"]
    forgot --> reset["ResetPasswordForm.tsx<br/>POST /user/reset-password"]
    reset --> login
    login --> auth["JWT httpOnly cookie + AuthContext.user"]
    auth --> dash["/dashboard"]

    dash --> q{user var mı?}
    q -->|Hayır| landing
    q -->|Evet| prof{isProfileComplete?}
    prof -->|Evet| dhome["DashboardHome"]
    prof -->|Hayır| pcomp["ProfileCompletionForm.tsx<br/>rol seç + role özel alanlar<br/>POST /user/complete-profile"]
    pcomp --> dhome

    dhome --> role{rol?}
    role -->|DENTIST| dn["Sidebar: orders / new order"]
    role -->|LAB_TECHNICIAN| tn["Sidebar: orders"]
    dhome --> profile["/dashboard/profile<br/>GET/PUT /dentist/profile OR /technician/profile"]
    dhome --> settings["/dashboard/settings<br/>PUT /user/change-password"]
    dhome --> orders["Orders — GELECEK (henüz kod yok)"]:::future
    dhome --> logout["POST /user/logout"] --> landing

    classDef future stroke-dasharray: 5 5,fill:#eee,color:#666
```

**Profile alanları:**
- `DENTIST` → `clinicName`, `clinicAddress`, `clinicCity`
- `LAB_TECHNICIAN` → `labName`, `labAddress`, `labCity`, `specialties[]`
- Ortak: `fullName`, `phone`, `role`

---

## 2) Sistem mimarisi + request flow

```mermaid
flowchart TD
    subgraph CLIENT["CLIENT — Next.js 16 + React 19, :3001"]
        ui["UI: AuthModal, LoginForm, RegisterForm, EmailVerificationForm,<br/>ForgotPasswordForm, ResetPasswordForm, ProfileCompletionForm,<br/>DashboardHome, DashboardProfile, DashboardSettings,<br/>Sidebar, Header (Atomic Design)"]
        ctx["AuthContext + useAuth + useForm (zod)"]
        svc["services/authService.ts"]
        http["lib/api.ts — Axios, withCredentials"]
        cenv["client/.env.local (opsiyonel)<br/>NEXT_PUBLIC_API_URL<br/>default http://localhost:3000/api/v1"]
    end

    subgraph SERVER["SERVER — Express 5 + TS, :3000, /api/v1"]
        mw["middleware: cors, cookieParser, express.json,<br/>authMiddleware (protect / softProtect),<br/>validatorMiddleware, errorMiddleware,<br/>404 handler"]
        routes["routes/v1: userRoute.ts, dentistRoute.ts, technicianRoute.ts"]
        ctrl["controllers: authController.ts, userController.ts,<br/>dentistController.ts, technicianController.ts"]
        svc2["services: authService.ts, userService.ts,<br/>dentistService.ts, technicianService.ts, emailService.ts"]
        db["config/database.ts — Prisma Client + PrismaPg adapter"]
        env["server/.env + server/.env.example + dotenv/config<br/>PORT, NODE_ENV<br/>DB_TARGET + DATABASE_URL_*<br/>JWT_SECRET, JWT_EXPIRES_IN, JWT_COOKIE_EXPIRES, COOKIE_DOMAIN<br/>EMAIL_USERNAME, EMAIL_PASSWORD, EMAIL_FROM, COMPANY_NAME, SEND_MSG_METHOD"]
    end

    PG[("PostgreSQL")]
    SMTP["Gmail SMTP OR OFFLINE console"]

    ui --> ctx --> svc --> http
    http -->|JSON + JWT cookie| mw
    mw --> routes --> ctrl --> svc2
    svc2 --> db --> PG
    svc2 -->|6-digit kod / reset maili| SMTP
    cenv -.-> http
    env -.-> SERVER

    subgraph FUTURE["GELECEK (kesikli)"]:::future
        ord["Order rota/controller/service + role-based order akışı"]
        ws["Socket.IO realtime notifications"]
        i18n["i18n EN + AR (RTL)"]
    end

    classDef future stroke-dasharray: 5 5,fill:#eee,color:#666
```

---

## 3) Environment / Config kutusu

**Yüklenme:** Server `import "dotenv/config"` (`index.ts` başı), `prisma.config.ts` da yükler. Client: Next.js `client/.env.local`, sadece `NEXT_PUBLIC_*` tarayıcıya.

**Dosyalar:** `server/.env` (gitignore'lu, **commit etme**) + `server/.env.example` + `.gitignore` (`.env*`, `!.env.example`, gitleaks). **Client'ta env dosyası yok** → varsayılan kullanılır.

**Kodda GERÇEKTEN kullanılan (server):** `PORT`(3000), `NODE_ENV`, `DB_TARGET`, `DATABASE_URL_NEON`, `DATABASE_URL_SERVER`, `DATABASE_URL_LAPTOP`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_EXPIRES`, `COOKIE_DOMAIN`, `EMAIL_USERNAME`, `EMAIL_PASSWORD`, `EMAIL_FROM`, `COMPANY_NAME`, `SEND_MSG_METHOD`, `API_BASE_URL`(test). **Client:** `NEXT_PUBLIC_API_URL`.

**Karar dalları:**
- `DB_TARGET = neon | server | laptop → DATABASE_URL_<TARGET> → fallback DATABASE_URL → yoksa HATA`
- `SEND_MSG_METHOD = ONLINE → Gmail SMTP | OFFLINE → console.log`
- `NODE_ENV = production → cookie secure + COOKIE_DOMAIN`
- `JWT_SECRET` yoksa server başlamaz; `JWT_EXPIRES_IN` format kontrolü

**`.env.example`'da var ama kodda kullanılmıyor (kesikli/planned):** `JWT_REFRESH_EXPIRES_IN`, `BASE_URL`, `SUPPORT_EMAIL`, `CORS_ORIGINS`, `S3_*`, `SENTRY_DSN`.
⚠️ `CORS_ORIGINS` örnekte var ama `index.ts` **hardcoded** `http://localhost:3001` kullanıyor.

---

## 4) Veri modeli (Prisma / PostgreSQL)

```
User 1─1 Dentist     (role=DENTIST)
User 1─1 Technician  (role=LAB_TECHNICIAN)
Dentist 1─N Order    Technician 1─N Order   (Order rotaları henüz yok — GELECEK)
```

---

## 5) İsim notları (düzeltme hatırlatıcısı — unutma!)

| Yanlış | Doğru |
|---|---|
| `rigister.tsx`, `LoginFrom.tsx` | `organisms/RegisterForm/RegisterForm.tsx`, `organisms/LoginForm/LoginForm.tsx` |
| `apiClient.ts`, `authServise.ts` | `lib/api.ts`, `services/authService.ts` |
| `technicanRoute.ts` | `technicianRoute.ts` |
| `User Profle service` | `userService.ts` |
| `emailService.ts55` | `emailService.ts` |
| `PostgreSQL database [database.ts]` | `config/database.ts` = **Prisma Client** → PostgreSQL |
| `authService.ts` (sunucu/client karışık) | iki ayrı: `client/src/services/authService.ts` vs `server/src/services/authService.ts` |

**Sunucu dosyaları (doğrulandı):** routes `userRoute.ts`/`dentistRoute.ts`/`technicianRoute.ts`; controllers `authController`/`userController`/`dentistController`/`technicianController`; services `authService`/`userService`/`dentistService`/`technicianService`/`emailService`; middleware `authMiddleware`/`validatorMiddleware`/`errorMiddleware`; config `database.ts`/`jwt.ts`/`databaseUrl.ts`. **CORS = `http://localhost:3001`.**

---

## 6) Order Management (GELECEK — Milestone 4)

Kesikli kutu; henüz kod yok. Backend'de Prisma `Order` modeli var ama `orderRoute/orderController/orderService` yok. **Önce tartış, sonra kendi branch'i (`feat/order-management`).**
