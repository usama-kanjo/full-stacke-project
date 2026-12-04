# KanjoLab — Backend Flow Chart

> **Scope:** sadece **server/** (Express 5 + TypeScript ESM, `/api/v1`, Prisma 7 + PostgreSQL).
> Proje taranarak üretildi; **mevcut hiçbir dosya değiştirilmedi**, bu yeni dosya eklendi.
> **Format:** Mermaid. Önceki `Plans/KanjoLab-FlowChart.md` (full-stack) ve `Plans/Flow Chart.md` dokunulmadı.

**Katman:** `routes/v1 → validators → middlewares (protect/softProtect) → controllers → services → Prisma (config/database.ts) → PostgreSQL`. Yan kanal `emailService → Gmail SMTP / OFFLINE console`. Config `config/jwt.ts`, `config/databaseUrl.ts`. Hata `middlewares/errorMiddleware.ts` (`globalError`), `utils/apiError.ts` (`ApiError`).

---

## 1) Sunucu başlatma (startup)

```mermaid
flowchart TD
    boot([Node process]) --> env["import dotenv/config<br/>(server/.env)"]
    env --> app["Express app kur"]
    app --> cors["cors: origin hardcoded http://localhost:3001<br/>+ credentials:true"]
    cors --> body["express.json + express.urlencoded + cookieParser"]
    body --> mount["router mount:<br/>/api/v1/user → userRoute<br/>/api/v1/dentist → dentistRoute<br/>/api/v1/technician → technicianRoute"]
    env --> jwtcfg["config/jwt.ts<br/>JWT_SECRET zorunlu (yoksa throw)<br/>JWT_EXPIRES_IN format kontrolü, default 90d"]
    env --> dburl["config/databaseUrl.ts<br/>DB_TARGET + DATABASE_URL_* + fallback DATABASE_URL"]
    mount --> connect["prismaConnect(): $connect + health check<br/>SELECT NOW() + version()"]
    connect -->|başarısız| exit["process.exit(1)"]
    connect -->|başarılı| listen["app.listen(PORT||3000)"]
    listen --> notfound["404 handler → ApiError"]
    notfound --> globalerr["globalError (errorMiddleware)"]
    listen --> unhandled["process.on unhandledRejection → server.close + exit(1)"]
```

---

## 2) Request lifecycle (tek istek)

```mermaid
flowchart TD
    req([HTTP request]) --> corsMw["CORS + cookieParser + json"]
    corsMw --> match{route match?}
    match -->|Hayır| nf["404 ApiError"] --> err
    match -->|Evet| val["validatorMiddleware<br/>(express-validator; hata → 400 ApiError)"]
    val --> guard{auth guard}
    guard -->|protect| prot["protect:<br/>token var mı? → 401<br/>jwt.verify → (hata fırlatır)<br/>user var mı? → 401<br/>isVerified? → 403<br/>req.user = user minus passwordHash"]
    guard -->|softProtect| soft["softProtect:<br/>token YOK → 401<br/>verify hatası YUTULUR<br/>user bulunursa req.user set; her durumda next()"]
    guard -->|none| ctrl
    prot --> ctrl["controller (thin, try/catch → next(error))"]
    soft --> ctrl
    ctrl --> svc["service (iş mantığı: bcrypt, JWT, kod üretimi, Prisma transaction)"]
    svc --> prisma["Prisma Client (PrismaPg adapter)"]
    prisma --> pg[("PostgreSQL")]
    pg --> svc
    svc --> email["emailService (opsiyonel)<br/>SEND_MSG_METHOD ONLINE→SMTP / OFFLINE→console"]
    svc --> ctrl
    ctrl --> res([HTTP response: { status, message, data }])
    svc -.->|hata| err
    ctrl -.->|next(error)| err["globalError<br/>dev: {status,error,message,stack}<br/>prod: {status,message}<br/>statusCode default 500"]
```

---

## 3) Auth / JWT akışı

```mermaid
flowchart TD
    register["POST /user/register<br/>createUserValidator"] --> rsvc["authService.register:<br/>email lowercase, password bcrypt,<br/>role=null,isVerified=false,isProfileComplete=false<br/>+ 6-digit kod + expires → emailService.sendVerificationCode"]
    rsvc --> setc["controller setCookie 'token'<br/>httpOnly, sameSite=lax, secure=prod, maxAge=JWT_COOKIE_EXPIRES*1d<br/>+domain prod&&COOKIE_DOMAIN"]
    login["POST /user/login<br/>loginUserValidator"] --> lsvc["authService.login:<br/>user bul + bcrypt.compare<br/>isVerified kontrol → JWT sign {id}"]
    lsvc --> setc
    verify["POST /user/verify-email<br/>softProtect"] --> vsvc["authService.verifyEmail(userId, code):<br/>kod + expires kontrol → isVerified=true<br/>kodlar temizlenir → yeni JWT + cookie"]
    resend["POST /user/resend-code<br/>softProtect"] --> rsvc2["authService.resendCode:<br/>yeni 6-digit + expires → sendVerificationCode"]
    forgot["POST /user/forgot-password<br/>forgotPasswordValidator"] --> fsvc["authService.forgotPassword:<br/>passwordResetCode + expires → sendPasswordResetEmail<br/>(user yoksa sessiz, mail bomb koruması)"]
    reset["POST /user/reset-password<br/>resetPasswordValidator"] --> psvc["authService.resetPassword(email, code, newPassword):<br/>kod + expires kontrol → passwordHash bcrypt → kodlar temizlenir"]
    logout["POST /user/logout<br/>protect"] --> ocsvc["authService.logout:<br/>cookie 'token' sil (httpOnly...)"]
    any["korumalı rotalar"] --> prot["protect"]
    prot --> extract["extractToken:<br/>req.cookies.token OR Authorization Bearer ..."]
    extract --> verifyjwt["jwt.verify(JWT_SECRET) → { id } → prisma.user.findUnique"]
```

---

## 4) Endpoint haritası (route → guard → controller → service)

| Method | Route | Validator | Guard | Controller | Service |
|---|---|---|---|---|---|
| POST | `/api/v1/user/register` | `createUserValidator` | — | `authController.register` | `authService.register` |
| POST | `/api/v1/user/login` | `loginUserValidator` | — | `authController.login` | `authService.login` |
| POST | `/api/v1/user/verify-email` | — | `softProtect` | `authController.verifyEmail` | `authService.verifyEmail` |
| POST | `/api/v1/user/resend-code` | — | `softProtect` | `authController.resendCode` | `authService.resendCode` |
| POST | `/api/v1/user/logout` | — | `protect` | `authController.logout` | `authService.logout` |
| POST | `/api/v1/user/complete-profile` | `completeProfileValidator` | `protect` | `userController.completeProfile` | `userService.completeProfile` |
| PUT | `/api/v1/user/change-password` | `changePasswordValidator` | `protect` | `userController.changePassword` | `userService.changePassword` |
| POST | `/api/v1/user/forgot-password` | `forgotPasswordValidator` | — | `authController.forgotPassword` | `authService.forgotPassword` |
| POST | `/api/v1/user/reset-password` | `resetPasswordValidator` | — | `authController.resetPassword` | `authService.resetPassword` |
| GET | `/api/v1/dentist/profile` | — | `protect` | `dentistController.getProfile` | `dentistService.getProfile` |
| PUT | `/api/v1/dentist/profile` | — | `protect` | `dentistController.updateProfile` | `dentistService.updateProfile` |
| GET | `/api/v1/technician/profile` | — | `protect` | `technicianController.getProfile` | `technicianService.getProfile` |
| PUT | `/api/v1/technician/profile` | — | `protect` | `technicianController.updateProfile` | `technicianService.updateProfile` |

**Base path:** `/api/v1`. **Content:** JSON. **CORS origin:** `http://localhost:3001`, `credentials:true`. **Port:** `PORT||3000`.
**Validators (userValidator.ts):** `createUserValidator`, `loginUserValidator`, `changePasswordValidator`, `forgotPasswordValidator`, `resetPasswordValidator`, `completeProfileValidator` → `validatorMiddleware`.

---

## 5) Service katmanı detayı

```mermaid
flowchart LR
    subgraph authSvc["authService.ts"]
        a1["register"]; a2["login"]; a3["verifyEmail"]; a4["resendCode"]
        a5["forgotPassword"]; a6["resetPassword"]; a7["logout"]; a8["JWT sign inline: jwt.sign({id}, JWT_SECRET, {expiresIn})"]
    end
    subgraph userSvc["userService.ts"]
        u1["completeProfile (Prisma transaction)"]; u2["changePassword"]
    end
    subgraph profSvc["dentistService / technicianService"]
        p1["getProfile"]; p2["updateProfile"]
    end
    subgraph emailSvc["emailService.ts"]
        e1["generateVerificationCode (6-digit)"]; e2["sendVerificationCode"]; e3["sendPasswordResetEmail"]
        e4["transporter Gmail SMTP"]; e5["SEND_MSG_METHOD ONLINE/OFFLINE"]
    end
    subgraph util["utils"]
        x1["ApiError"]
    end
```

**completeProfile (rol atama — transaction):** `role` set; `isProfileComplete=true`;
`DENTIST → Dentist` (clinicName/clinicAddress/clinicCity), `LAB_TECHNICIAN → Technician` (labName/labAddress/labCity/specialties[]); ortak `fullName`,`phone`.

---

## 6) Veritabanı (Prisma schema → PostgreSQL)

```mermaid
erDiagram
    User ||--o| Dentist : "1-1 (dentist)"
    User ||--o| Technician : "1-1 (technician)"
    Dentist ||--o{ Order : "1-N creates"
    Technician ||--o{ Order : "1-N assigned"
    User {
        int id PK
        string email UK
        string passwordHash
        Role role "DENTIST|LAB_TECHNICIAN|null"
        bool isProfileComplete
        string emailVerificationCode "VarChar6 nullable"
        datetime emailVerificationExpires
        bool isVerified
        string passwordResetCode "VarChar6 nullable"
        datetime passwordResetExpires
        datetime createdAt
        datetime updatedAt
    }
    Dentist {
        int id PK
        int userId UK
        string fullName
        string phone
        string clinicName
        string clinicAddress
        string clinicCity
        datetime createdAt
        datetime updatedAt
    }
    Technician {
        int id PK
        int userId UK
        string fullName
        string phone
        string labName
        string labAddress
        string labCity
        stringArray specialties
        datetime createdAt
        datetime updatedAt
    }
    Order {
        int id PK
        int dentistId FK
        string patientName
        string toothNumber
        string workType
        string shade
        string urgency "NORMAL|ACIL"
        string description
        int technicianId FK
        OrderStatus status "PENDING|IN_PROGRESS|COMPLETED|CANCELLED"
        decimal price
        string currency "TRY"
        datetime deadline
        datetime createdAt
        datetime updatedAt
    }
```

**Enum:** `Role { DENTIST, LAB_TECHNICIAN }`, `OrderStatus { PENDING, IN_PROGRESS, COMPLETED, CANCELLED }`.
**Cascade:** Dentist/Technician `onDelete: Cascade` → User. **Index:** `User(emailVerificationCode)`, `User(isVerified)`, `Order(dentistId/technicianId/status)`. **@@map:** `users`,`dentists`,`technicians`,`orders`.
**Provider:** `postgresql`; generated client `server/src/generated/prisma`; Prisma 7 + `@prisma/adapter-pg`.

---

## 7) Order Management (GELECEK)

⚠️ **`Order` Prisma modeli + `OrderStatus` enum şema'da HAZIR**, ama **`orderRoute.ts` / `orderController` / `orderService` YOK**, `/api/v1/order*` mount edilmemiş. Milestone 4. **Önce tartış → kendi branch `feat/order-management` → `protect` + `DENTIST`/`LAB_TECHNICIAN` role guard + CRUD + status geçişleri (PENDING→IN_PROGRESS→COMPLETED/CANCELLED) + technician atama.** Kesikli kutu.

---

## 8) Environment / Config (server/.env + .env.example)

`dotenv/config`; **`server/.env` commit etme** (`.env*` gitignore + gitleaks; `.env.example` commit'li).
**Kullanılan:** `PORT`, `NODE_ENV`, `DB_TARGET`, `DATABASE_URL_NEON`, `DATABASE_URL_SERVER`, `DATABASE_URL_LAPTOP`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_EXPIRES`, `COOKIE_DOMAIN`, `EMAIL_USERNAME`, `EMAIL_PASSWORD`, `EMAIL_FROM`, `COMPANY_NAME`, `SEND_MSG_METHOD`, `API_BASE_URL`(test).
**Karar:** `DB_TARGET=neon|server|laptop→DATABASE_URL_<T>→DATABASE_URL→HATA`; `SEND_MSG_METHOD=ONLINE→SMTP|OFFLINE→console`; `NODE_ENV=production→secure cookie+COOKIE_DOMAIN`; `JWT_SECRET` zorunlu.
**Örnekte var/yok sayılan:** `JWT_REFRESH_EXPIRES_IN`, `BASE_URL`, `SUPPORT_EMAIL`, `CORS_ORIGINS`, `S3_*`, `SENTRY_DSN`.
⚠️ **CORS hardcoded `http://localhost:3001`**, `CORS_ORIGINS` kullanılmıyor. `start` script'inde `npm` geçiyor (kural yarn-only).
