import type { NextFunction, Request, Response } from "express";
import jwtConfig from "../config/jwt.js";
import * as authService from "../services/authService.js";
import * as sessionService from "../services/sessionService.js";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    const result = await authService.register(email, password);

    res.status(201).json({
      status: result.status,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);

    await sessionService.createSession(res, {
      id: result.data.user.id,
      email: result.data.user.email,
      isVerified: result.data.user.isVerified,
    });

    res.status(200).json({
      status: result.status,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, verificationCode } = req.body;
    const result = await authService.verifyEmail(email, verificationCode);

    await sessionService.createSession(res, {
      id: result.data.user.id,
      email: result.data.user.email,
      isVerified: true,
    });

    res.status(200).json({
      status: result.status,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};

export const resendCode = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email } = req.body;
    const result = await authService.resendCode(email);

    res.status(200).json({
      status: result.status,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await sessionService.revokeSession(
      req.user!.id,
      req.cookies?.[jwtConfig.REFRESH_COOKIE],
      res,
    );

    res.status(200).json({
      status: "success",
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await sessionService.refreshSession(
      req.cookies?.[jwtConfig.REFRESH_COOKIE],
      res,
    );

    res.status(200).json({
      status: "success",
      message: "Session refreshed",
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAll = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await sessionService.revokeAllSessions(req.user!.id, res);

    res.status(200).json({
      status: "success",
      message: "All sessions revoked",
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await authService.getMe(req.user!.id);

    res.status(200).json({
      status: "success",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email } = req.body;
    const result = await authService.forgotPassword(email);
    res.status(200).json({
      status: result.status,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, code, newPassword } = req.body;
    const result = await authService.resetPassword(email, code, newPassword);
    res.status(200).json({
      status: result.status,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
