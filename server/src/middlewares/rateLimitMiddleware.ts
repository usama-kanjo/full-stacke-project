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

/** Genel API koruması — 300 istek / 15 dakika / IP */
export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
});

/** Kaba kuvvet parola denemesi — 5 istek / 15 dakika / IP */
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

/** Toplu hesap açma — 3 istek / saat / IP */
export const registerLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
});

/** Kod tahmini — 10 istek / 15 dakika / IP */
export const verifyEmailLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

/** Kod tahmini — 5 istek / 15 dakika / IP */
export const resetPasswordLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

/** E-posta bombalama — 3 istek / saat / e-posta */
export const forgotPasswordLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: emailKey,
});

/** E-posta bombalama — 3 istek / saat / e-posta (token'lı kullanıcı) */
export const resendCodeLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: userEmailKey,
});
