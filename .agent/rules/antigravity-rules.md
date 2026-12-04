---
trigger: always_on
---

# IDE Anti-Gravity Vibecoding Rules
_Target Stack: Next.js 16 (React 19) · TypeScript · Express 5 · Prisma · PostgreSQL_

This document defines the rules for a **fluid, readable, and gravity-free**
(vibe-focused) development experience between frontend and backend.

---

## 1. Core Principle

> Code is successful when it does not tire the reader's mind.

- Code must be **as understandable** as it is functional.
- Every file, function, and variable carries **a single intent**.
- Complexity is reduced, flow is preserved.

---

## 2. Frontend Rules (Next.js 16 · React 19)

### 2.1 Component Design
- Every component has **a single responsibility**.
- 1 file = 1 main component.
- Component length should ideally **not exceed 150 lines**.

---

### 2.2 React & State
- Server Components are the default.
- Client Components are used **only when interaction is required**.
- `useEffect` is the last resort.
- Derived state is not kept.

---

### 2.3 Data Fetching
- Axios is used only inside the **API / service layer**.
- Axios is never called directly inside a component.

```ts
// client/services/user.service.ts
export const getUser = () => api.get("/user");
````

---

### 2.4 Notifications (Sonner)

* Toast = feedback, not business logic.
* Messages are short and in human language.

---

## 3. Backend Rules (Express 5 · Node.js)

### 3.1 Layer Flow

```txt
Route → Controller → Service → Prisma
```

* Route: routing only
* Controller: request / response
* Service: business logic

**Business logic does not belong in the controller.**

---

### 3.2 Validation

* All inputs are validated with `express-validator`.
* Validation is separate from the controller.
* Error messages are clear and frontend-friendly.

---

### 3.3 Error Handling

* Try/catch is not written inside the controller.
* Global error middleware is used.
* Every error:

  * HTTP status
  * Clear message
  * (Optional) internal error code

---

## 4. Database & Prisma

* Prisma schema is **the single source of truth**.
* Migration names are meaningful.
* `select *` is not used.
* If a transaction is needed, it is stated explicitly.

---

## 5. Environment & Config

* `.env` contains only environment values.
* It does not contain logic.
* Frontend and backend envs are separate.

```txt
.env
.env.local
```

---

## 6. Directory Discipline

* `controllers/` → thin, readable
* `services/` → business logic
* `middlewares/` → contains side effects
* `utils/` → pure functions

If a file is hard to read, it is **in the wrong place**.

---

## 7. Naming Convention

* Boolean: `is`, `has`, `can`
* Function: starts with a verb
* File names are consistent (`kebab-case` or `camelCase`)

---

## 8. Anti-Patterns

* Premature optimization
* God component / God service
* Excessive abstraction
* "I'll clean it up later" code

---

## 9. Vibecoding with AI

* AI is a **pair programmer**.
* No copy-paste.
* Generated code:

  1. Is readable
  2. Is understandable
  3. Is adapted to the project

---

## 10. Final Rule

> Code may defy gravity,
> but it must not bring down a teammate.

```
