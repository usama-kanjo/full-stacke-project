import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database.js";
import jwtConfig from "../config/jwt.js";
import ApiError from "../utils/apiError.js";

const extractToken = (req: Request): string | undefined => {
  if (req.cookies?.token) {
    return req.cookies.token;
  }
  if (req.headers.authorization?.startsWith("Bearer")) {
    return req.headers.authorization.split(" ")[1];
  }
  return undefined;
};

const getUserFromToken = async (token: string) => {
  const decoded = jwt.verify(token, jwtConfig.JWT_SECRET) as {
    id: number;
    type?: string;
  };

  if (decoded.type !== "access") {
    throw new ApiError("Invalid token type", 401);
  }

  return prisma.user.findUnique({ where: { id: decoded.id } });
};

export const protect = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token = extractToken(req);

  if (!token) {
    return next(
      new ApiError(
        "You are not logged in! Please log in to get access.",
        401,
      ),
    );
  }

  let currentUser: Awaited<ReturnType<typeof getUserFromToken>>;

  try {
    currentUser = await getUserFromToken(token);
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }
    return next(new ApiError("Session expired. Please log in again.", 401));
  }

  if (!currentUser) {
    return next(
      new ApiError("The user belonging to this token no longer exists.", 401),
    );
  }

  if (!currentUser.isVerified) {
    return next(
      new ApiError(
        "Please verify your email address to activate your account.",
        403,
      ),
    );
  }

  const { passwordHash: _, ...userWithoutPassword } = currentUser;
  req.user = userWithoutPassword;
  next();
};
