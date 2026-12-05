import type { Response } from "express";
import { randomUUID } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "../config/database.js";
import jwtConfig from "../config/jwt.js";
import ApiError from "../utils/apiError.js";
import { hashToken } from "../utils/crypto.js";
import { parseDurationMs } from "../utils/duration.js";

export type SessionUser = {
  id: number;
  email: string;
  isVerified: boolean;
};

const isProduction = () => process.env.NODE_ENV === "production";

const cookieBase = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax" as const,
  ...(isProduction() && process.env.COOKIE_DOMAIN
    ? { domain: process.env.COOKIE_DOMAIN }
    : {}),
});

const accessMaxAge = parseDurationMs(jwtConfig.JWT_EXPIRES_IN);
const refreshMaxAge = parseDurationMs(jwtConfig.JWT_REFRESH_EXPIRES_IN);

type ExpiresIn = Exclude<SignOptions["expiresIn"], undefined>;

const signAccessToken = (user: SessionUser): string =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
      isVerified: user.isVerified,
      type: "access",
    },
    jwtConfig.JWT_SECRET,
    { expiresIn: jwtConfig.JWT_EXPIRES_IN as ExpiresIn },
  );

const signRefreshToken = (userId: number): string =>
  jwt.sign(
    { id: userId, jti: randomUUID(), type: "refresh" },
    jwtConfig.JWT_SECRET,
    { expiresIn: jwtConfig.JWT_REFRESH_EXPIRES_IN as ExpiresIn },
  );

const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  const base = cookieBase();

  res.cookie(jwtConfig.ACCESS_COOKIE, accessToken, {
    ...base,
    path: "/",
    maxAge: accessMaxAge,
  });

  res.cookie(jwtConfig.REFRESH_COOKIE, refreshToken, {
    ...base,
    path: jwtConfig.REFRESH_COOKIE_PATH,
    maxAge: refreshMaxAge,
  });
};

/**
 * Clears both auth cookies. The options must match the ones used when the
 * cookies were set, otherwise browsers keep them.
 */
export const clearAuthCookies = (res: Response) => {
  const base = cookieBase();

  res.clearCookie(jwtConfig.ACCESS_COOKIE, { ...base, path: "/" });
  res.clearCookie(jwtConfig.REFRESH_COOKIE, {
    ...base,
    path: jwtConfig.REFRESH_COOKIE_PATH,
  });
};

const persistRefreshToken = async (userId: number, token: string) => {
  const hash = hashToken(token);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { validTokens: true, maxActiveSessions: true },
  });

  const next = [...user.validTokens, hash].slice(
    -Math.max(1, user.maxActiveSessions),
  );

  await prisma.user.update({
    where: { id: userId },
    data: { validTokens: next },
  });
};

export const createSession = async (res: Response, user: SessionUser) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user.id);

  await persistRefreshToken(user.id, refreshToken);
  setAuthCookies(res, accessToken, refreshToken);

  return { accessToken, refreshToken };
};

export const refreshSession = async (
  refreshToken: string | undefined,
  res: Response,
) => {
  if (!refreshToken) {
    throw new ApiError("Refresh token missing", 401);
  }

  let decoded: { id: number; type?: string };

  try {
    decoded = jwt.verify(refreshToken, jwtConfig.JWT_SECRET) as {
      id: number;
      type?: string;
    };
  } catch {
    clearAuthCookies(res);
    throw new ApiError("Invalid or expired session", 401);
  }

  if (decoded.type !== "refresh") {
    throw new ApiError("Invalid session token", 401);
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.id } });

  if (!user) {
    clearAuthCookies(res);
    throw new ApiError("User no longer exists", 401);
  }

  const oldHash = hashToken(refreshToken);

  if (!user.validTokens.includes(oldHash)) {
    clearAuthCookies(res);
    throw new ApiError("Session revoked. Please log in again.", 401);
  }

  const newAccessToken = signAccessToken({
    id: user.id,
    email: user.email,
    isVerified: user.isVerified,
  });
  const newRefreshToken = signRefreshToken(user.id);
  const newHash = hashToken(newRefreshToken);

  const nextTokens = user.validTokens.map(hash =>
    hash === oldHash ? newHash : hash,
  );
  await prisma.user.update({
    where: { id: user.id },
    data: { validTokens: nextTokens },
  });

  setAuthCookies(res, newAccessToken, newRefreshToken);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

export const revokeSession = async (
  userId: number,
  refreshToken: string | undefined,
  res: Response,
) => {
  if (refreshToken) {
    const hash = hashToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { validTokens: true },
    });

    if (user?.validTokens.includes(hash)) {
      await prisma.user.update({
        where: { id: userId },
        data: { validTokens: user.validTokens.filter(item => item !== hash) },
      });
    }
  }

  clearAuthCookies(res);
};

export const revokeAllSessions = async (userId: number, res: Response) => {
  await prisma.user.update({
    where: { id: userId },
    data: { validTokens: [] },
  });

  clearAuthCookies(res);
};
