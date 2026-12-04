import type { NextFunction, Request, Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import ApiError from "../utils/apiError.js";

type RateLimitConfig = {
  windowMs: number;
  limit: number;
  keyGenerator?: (req: Request) => string;
};

const isDisabled = (): boolean => process.env.RATE_LIMIT_DISABLED === "true";

const ipKey = (req: Request): string => `ip:${ipKeyGenerator(req.ip ?? "unknown")}`;

const emailKey = (req: Request): string => {
  const email
    = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  return email ? `email:${email}` : ipKey(req);
};

const userEmailKey = (req: Request): string => {
  const email = req.user?.email?.trim().toLowerCase();
  return email ? `email:${email}` : ipKey(req);
};

const onLimitReached = (
  _req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  next(new ApiError("Too many requests. Please try again later.", 429));
};

const createLimiter = ({
  windowMs,
  limit,
  keyGenerator = ipKey,
}: RateLimitConfig) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: onLimitReached,
    skip: isDisabled,
    keyGenerator,
  });

/** Global API protection — 300 requests / 15 min / IP */
export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
});

/** Brute-force password attempts — 5 requests / 15 min / IP */
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

/** Bulk account creation — 3 requests / hour / IP */
export const registerLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
});

/** Code guessing — 10 requests / 15 min / IP */
export const verifyEmailLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

/** Code guessing — 5 requests / 15 min / IP */
export const resetPasswordLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

/** Email bombing — 3 requests / hour / email */
export const forgotPasswordLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: emailKey,
});

/** Email bombing — 3 requests / hour / email (authenticated user) */
export const resendCodeLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: userEmailKey,
});
