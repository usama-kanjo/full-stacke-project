/**
 * FAZ 0.4 — Rate limit acceptance test.
 *
 * Usage:
 *   1) Start a fresh server (counters are in-memory, restart = reset):
 *        cd server
 *        SEND_MSG_METHOD=OFFLINE RATE_LIMIT_DISABLED=false yarn dev
 *   2) Run the test:
 *        cd server
 *        yarn test:rate-limit
 *
 * Notes:
 * - Do not run against a server with `RATE_LIMIT_DISABLED=true`; no 429 will be returned.
 * - Restart the server before running again against the same instance.
 * - If SEND_MSG_METHOD=ONLINE, the resend-code test is skipped (emails would go to fake addresses).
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
    // plain text response
  }
  return { status: response.status, body: parsed, headers: response.headers };
};

const messageOf = (response: ApiResponse): string => {
  const body = response.body as { message?: string } | null;
  return body?.message ?? "<no message>";
};

const check = (name: string, expected: string, actual: string, ok: boolean) => {
  results.push({ name, expected, actual, ok });
  console.log(
    `${ok ? "  ✅ PASS" : "  ❌ FAIL"}  ${name} (expected: ${expected}, got: ${actual})`,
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
    `${name} — RateLimit header`,
    "present",
    rateLimit ? "present" : "missing",
    Boolean(rateLimit),
  );
  check(
    `${name} — Retry-After header`,
    "present",
    retryAfter ? retryAfter : "missing",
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
  console.log(" FAZ 0.4 — Rate Limit Acceptance Test");
  console.log(` Target: ${BASE_URL}`);
  console.log("════════════════════════════════════════════════════════════");

  // 1) Login: 5 / 15 min / IP
  console.log("\n1) Login — 5 requests / 15 min / IP");
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await request("/login", {
      email: email("missing"),
      password: "WrongPass123",
    });
    checkStatus(`login attempt ${attempt}`, 401, response);
  }
  const sixthLogin = await request("/login", {
    email: email("missing"),
    password: "WrongPass123",
  });
  checkStatus("login attempt 6 → 429", 429, sixthLogin);
  console.log(`  ℹ️  message: ${messageOf(sixthLogin)}`);
  checkHeaders("login attempt 6", sixthLogin);

  // 2) Register: 3 / hour / IP
  console.log("\n2) Register — 3 requests / hour / IP");
  let firstRegister: ApiResponse | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await request("/register", {
      email: email(`register${attempt}`),
      password: "RateLimit123",
    });
    if (attempt === 1) firstRegister = response;
    checkNotStatus(`register attempt ${attempt}`, 429, response);
  }
  const fourthRegister = await request("/register", {
    email: email("register4"),
    password: "RateLimit123",
  });
  checkStatus("register attempt 4 → 429", 429, fourthRegister);

  // 3) Resend-code: 3 / hour / email (token required)
  console.log("\n3) Resend-code — 3 requests / hour / email");
  const tokenCookie = firstRegister
    ? extractTokenCookie(firstRegister)
    : undefined;
  if (!tokenCookie) {
    console.log(
      "  ⚠️  SKIP: register response has no token cookie (try with SEND_MSG_METHOD=OFFLINE).",
    );
  } else {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await request("/resend-code", {}, tokenCookie);
      checkNotStatus(`resend-code attempt ${attempt}`, 429, response);
    }
    const fourthResend = await request("/resend-code", {}, tokenCookie);
    checkStatus("resend-code attempt 4 → 429", 429, fourthResend);
  }

  // 4) Forgot-password: 3 / hour / email
  console.log("\n4) Forgot-password — 3 requests / hour / email");
  const forgotEmail = email("forgot");
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await request("/forgot-password", { email: forgotEmail });
    checkNotStatus(`forgot-password attempt ${attempt}`, 429, response);
  }
  const fourthForgot = await request("/forgot-password", {
    email: forgotEmail,
  });
  checkStatus("forgot-password attempt 4 → 429", 429, fourthForgot);

  const otherEmailForgot = await request("/forgot-password", {
    email: email("forgot-other"),
  });
  checkNotStatus(
    "different email → not 429 (key is email-based)",
    429,
    otherEmailForgot,
  );

  // 5) Reset-password: 5 / 15 min / IP
  console.log("\n5) Reset-password — 5 requests / 15 min / IP");
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await request("/reset-password", {
      email: email("reset"),
      code: "000000",
      newPassword: "RateLimit123",
    });
    checkStatus(`reset-password attempt ${attempt} → 400`, 400, response);
  }
  const sixthReset = await request("/reset-password", {
    email: email("reset"),
    code: "000000",
    newPassword: "RateLimit123",
  });
  checkStatus("reset-password attempt 6 → 429", 429, sixthReset);

  // 6) Verify-email: 10 / 15 min / IP (counted even without a token)
  console.log("\n6) Verify-email — 10 requests / 15 min / IP");
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await request("/verify-email", {
      verificationCode: "000000",
    });
    checkStatus(`verify-email attempt ${attempt} → 401`, 401, response);
  }
  const eleventhVerify = await request("/verify-email", {
    verificationCode: "000000",
  });
  checkStatus("verify-email attempt 11 → 429", 429, eleventhVerify);

  const failed = results.filter(result => !result.ok);
  const passed = results.length - failed.length;

  console.log("\n════════════════════════════════════════════════════════════");
  console.log(` RESULT: PASS=${passed}  FAIL=${failed.length}`);
  console.log("════════════════════════════════════════════════════════════");

  if (failed.length > 0) {
    console.log("\nFailed checks:");
    for (const result of failed) {
      console.log(
        `  - ${result.name} | expected: ${result.expected} | got: ${result.actual}`,
      );
    }
    process.exitCode = 1;
  }
};

run().catch((error: unknown) => {
  console.error(
    "\n❌ Test could not run:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
