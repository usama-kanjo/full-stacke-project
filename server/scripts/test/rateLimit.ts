/**
 * FAZ 0.4 — Rate limit kabul testi.
 *
 * Kullanım:
 *   1) Taze bir server başlat (sayaçlar in-memory, restart = sıfırlama):
 *        cd server
 *        SEND_MSG_METHOD=OFFLINE RATE_LIMIT_DISABLED=false yarn dev
 *   2) Testi çalıştır:
 *        cd server
 *        yarn test:rate-limit
 *
 * Notlar:
 * - `RATE_LIMIT_DISABLED=true` olan server'a karşı çalıştırma; hiç 429 gelmez.
 * - Aynı server'a karşı tekrar çalıştırmadan önce server'ı restart et.
 * - SEND_MSG_METHOD=ONLINE ise resend-code testi atlanır (sahte adreslere mail gider).
 */

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3000";
const USER_API = `${BASE_URL}/api/v1/user`;

type ApiResponse = {
  status: number;
  body: unknown;
  headers: Headers;
};

type TestResult = {
  name: string;
  expected: string;
  actual: string;
  ok: boolean;
};

const results: TestResult[] = [];

const request = async (
  path: string,
  body: unknown,
  cookie?: string,
): Promise<ApiResponse> => {
  const response = await fetch(`${USER_API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // plain text yanıt
  }
  return { status: response.status, body: parsed, headers: response.headers };
};

const messageOf = (response: ApiResponse): string => {
  const body = response.body as { message?: string } | null;
  return body?.message ?? "<mesaj yok>";
};

const check = (name: string, expected: string, actual: string, ok: boolean) => {
  results.push({ name, expected, actual, ok });
  console.log(
    `${ok ? "  ✅ PASS" : "  ❌ FAIL"}  ${name} (beklenen: ${expected}, gelen: ${actual})`,
  );
};

const checkStatus = (name: string, expected: number, response: ApiResponse) => {
  check(name, String(expected), String(response.status), response.status === expected);
};

const checkNotStatus = (
  name: string,
  unexpected: number,
  response: ApiResponse,
) => {
  check(
    name,
    `!= ${unexpected}`,
    String(response.status),
    response.status !== unexpected,
  );
};

const checkHeaders = (name: string, response: ApiResponse) => {
  const rateLimit = response.headers.get("ratelimit") ?? response.headers.get("ratelimit-policy");
  const retryAfter = response.headers.get("retry-after");
  check(
    `${name} — RateLimit başlığı`,
    "var",
    rateLimit ? "var" : "yok",
    Boolean(rateLimit),
  );
  check(
    `${name} — Retry-After başlığı`,
    "var",
    retryAfter ? retryAfter : "yok",
    Boolean(retryAfter),
  );
};

const extractTokenCookie = (response: ApiResponse): string | undefined => {
  const cookies = response.headers.getSetCookie?.() ?? [];
  const tokenCookie = cookies.find(cookie => cookie.startsWith("token="));
  return tokenCookie?.split(";")[0];
};

const run = async () => {
  const stamp = Date.now();
  const email = (label: string) =>
    `rl_${label}_${stamp}_${Math.random().toString(36).slice(2, 8)}@example.com`;

  console.log("════════════════════════════════════════════════════════════");
  console.log(" FAZ 0.4 — Rate Limit Kabul Testi");
  console.log(` Hedef: ${BASE_URL}`);
  console.log("════════════════════════════════════════════════════════════");

  // 1) Login: 5 / 15 dk / IP
  console.log("\n1) Login — 5 istek / 15 dk / IP");
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await request("/login", {
      email: email("missing"),
      password: "WrongPass123",
    });
    checkStatus(`login ${attempt}. deneme`, 401, response);
  }
  const sixthLogin = await request("/login", {
    email: email("missing"),
    password: "WrongPass123",
  });
  checkStatus("login 6. deneme → 429", 429, sixthLogin);
  console.log(`  ℹ️  mesaj: ${messageOf(sixthLogin)}`);
  checkHeaders("login 6. deneme", sixthLogin);

  // 2) Register: 3 / saat / IP
  console.log("\n2) Register — 3 istek / saat / IP");
  let firstRegister: ApiResponse | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await request("/register", {
      email: email(`register${attempt}`),
      password: "RateLimit123",
    });
    if (attempt === 1) firstRegister = response;
    checkNotStatus(`register ${attempt}. deneme`, 429, response);
  }
  const fourthRegister = await request("/register", {
    email: email("register4"),
    password: "RateLimit123",
  });
  checkStatus("register 4. deneme → 429", 429, fourthRegister);

  // 3) Resend-code: 3 / saat / e-posta (token gerekli)
  console.log("\n3) Resend-code — 3 istek / saat / e-posta");
  const tokenCookie = firstRegister
    ? extractTokenCookie(firstRegister)
    : undefined;
  if (!tokenCookie) {
    console.log(
      "  ⚠️  SKIP: register yanıtında token cookie yok (SEND_MSG_METHOD=OFFLINE ile dene).",
    );
  } else {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await request("/resend-code", {}, tokenCookie);
      checkNotStatus(`resend-code ${attempt}. deneme`, 429, response);
    }
    const fourthResend = await request("/resend-code", {}, tokenCookie);
    checkStatus("resend-code 4. deneme → 429", 429, fourthResend);
  }

  // 4) Forgot-password: 3 / saat / e-posta
  console.log("\n4) Forgot-password — 3 istek / saat / e-posta");
  const forgotEmail = email("forgot");
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await request("/forgot-password", { email: forgotEmail });
    checkNotStatus(`forgot-password ${attempt}. deneme`, 429, response);
  }
  const fourthForgot = await request("/forgot-password", {
    email: forgotEmail,
  });
  checkStatus("forgot-password 4. deneme → 429", 429, fourthForgot);

  const otherEmailForgot = await request("/forgot-password", {
    email: email("forgot-other"),
  });
  checkNotStatus(
    "farklı e-posta → 429 değil (anahtar e-posta bazlı)",
    429,
    otherEmailForgot,
  );

  // 5) Reset-password: 5 / 15 dk / IP
  console.log("\n5) Reset-password — 5 istek / 15 dk / IP");
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await request("/reset-password", {
      email: email("reset"),
      code: "000000",
      newPassword: "RateLimit123",
    });
    checkStatus(`reset-password ${attempt}. deneme → 400`, 400, response);
  }
  const sixthReset = await request("/reset-password", {
    email: email("reset"),
    code: "000000",
    newPassword: "RateLimit123",
  });
  checkStatus("reset-password 6. deneme → 429", 429, sixthReset);

  // 6) Verify-email: 10 / 15 dk / IP (token'sız da sayılır)
  console.log("\n6) Verify-email — 10 istek / 15 dk / IP");
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await request("/verify-email", {
      verificationCode: "000000",
    });
    checkStatus(`verify-email ${attempt}. deneme → 401`, 401, response);
  }
  const eleventhVerify = await request("/verify-email", {
    verificationCode: "000000",
  });
  checkStatus("verify-email 11. deneme → 429", 429, eleventhVerify);

  const failed = results.filter(result => !result.ok);
  const passed = results.length - failed.length;

  console.log("\n════════════════════════════════════════════════════════════");
  console.log(` SONUÇ: PASS=${passed}  FAIL=${failed.length}`);
  console.log("════════════════════════════════════════════════════════════");

  if (failed.length > 0) {
    console.log("\nBaşarısız kontroller:");
    for (const result of failed) {
      console.log(
        `  - ${result.name} | beklenen: ${result.expected} | gelen: ${result.actual}`,
      );
    }
    process.exitCode = 1;
  }
};

run().catch((error: unknown) => {
  console.error(
    "\n❌ Test çalıştırılamadı:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
