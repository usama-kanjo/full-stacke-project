import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";
import ApiError from "../utils/apiError.js";
import {
  generateSecureCode,
  hashCode,
  verifyCodeHash,
} from "../utils/crypto.js";
import {
  sendPasswordResetEmail,
  sendVerificationCode,
} from "./emailService.js";

export const register = async (email: string, password: string) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ApiError("User already exists with this email", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const verificationCode = generateSecureCode();
  const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: hashedPassword,
      emailVerificationCode: hashCode(verificationCode),
      emailVerificationExpires: verificationExpires,
      emailVerificationAttempts: 0,
      isVerified: false,
    },
  });

  await sendVerificationCode({ email: user.email, code: verificationCode });

  const { emailVerificationCode: _, ...rest } = user;
  const userWithoutPassword = {
    ...rest,
    passwordHash: undefined,
    emailVerificationCode: undefined,
  };

  if (process.env.NODE_ENV === "development") {
    console.log("New user registered:", user.email);
    console.log("Verification code:", verificationCode);
  }

  return {
    status: "success",
    message:
      "Registration successful! Please check your email for the 6-digit verification code.",
    data: { user: userWithoutPassword },
  };
};

export const verifyEmail = async (email: string, code: string | number) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new ApiError("User not found", 404);
  }

  if (user.isVerified) {
    throw new ApiError("Email already verified", 400);
  }

  if (user.emailVerificationAttempts >= 5) {
    throw new ApiError(
      "Too many invalid attempts. Please request a new code.",
      400,
    );
  }

  if (!user.emailVerificationCode || !user.emailVerificationExpires) {
    throw new ApiError(
      "No active verification code. Please request a new one.",
      400,
    );
  }

  if (new Date() > user.emailVerificationExpires) {
    throw new ApiError(
      "Verification code has expired. Please request a new one.",
      400,
    );
  }

  const codeStr = String(code).trim();

  if (!verifyCodeHash(codeStr, user.emailVerificationCode)) {
    const attempts = user.emailVerificationAttempts + 1;
    const exhausted = attempts >= 5;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationAttempts: attempts,
        ...(exhausted && {
          emailVerificationCode: null,
          emailVerificationExpires: null,
        }),
      },
    });

    throw new ApiError(
      exhausted
        ? "Too many invalid attempts. Please request a new code."
        : "Invalid verification code",
      400,
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      isVerified: true,
      emailVerificationCode: null,
      emailVerificationExpires: null,
      emailVerificationAttempts: 0,
    },
  });

  return {
    status: "success",
    message: "Email verified successfully",
    data: {
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        isVerified: true,
        role: updatedUser.role,
        isProfileComplete: updatedUser.isProfileComplete,
      },
    },
  };
};

export const resendCode = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.isVerified) {
    return {
      status: "success",
      message:
        "If an account with that email needs verification, a new code has been sent.",
    };
  }

  const newCode = generateSecureCode();
  const newExpires = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerificationCode: hashCode(newCode),
      emailVerificationExpires: newExpires,
      emailVerificationAttempts: 0,
    },
  });

  await sendVerificationCode({ email: user.email, code: newCode });

  if (process.env.NODE_ENV === "development") {
    console.log("Verification code resent:", user.email);
    console.log("New code:", newCode);
  }

  return {
    status: "success",
    message:
      "If an account with that email needs verification, a new code has been sent.",
  };
};

export const login = async (email: string, password: string) => {
  if (!email || !password) {
    throw new ApiError("Please provide email and password", 400);
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new ApiError("Incorrect email or password", 401);
  }

  if (!user.isVerified) {
    throw new ApiError(
      "Please verify your email address before logging in",
      403,
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError("Incorrect email or password", 401);
  }

  const { emailVerificationCode: _, ...rest } = user;
  const userWithoutPassword = {
    ...rest,
    passwordHash: undefined,
    emailVerificationCode: undefined,
  };

  if (process.env.NODE_ENV === "development") {
    console.log("User logged in:", user.email);
  }

  return {
    status: "success",
    message: "Login successful",
    data: { user: userWithoutPassword },
  };
};

export const getMe = async (userId: number) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      isVerified: true,
      isProfileComplete: true,
    },
  });

  if (!user) {
    throw new ApiError("User not found", 404);
  }

  return { user };
};

export const forgotPassword = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return {
      status: "success",
      message: "If the email exists, a reset code will be sent",
    };
  }

  if (!user.isVerified) {
    throw new ApiError("Please verify your email first", 400);
  }

  const resetCode = generateSecureCode();
  const resetExpires = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetCode: hashCode(resetCode),
      passwordResetExpires: resetExpires,
      passwordResetAttempts: 0,
    },
  });

  await sendPasswordResetEmail({ email: user.email, code: resetCode });

  if (process.env.NODE_ENV === "development") {
    console.log("Password reset requested:", user.email);
    console.log("Reset code:", resetCode);
  }

  return {
    status: "success",
    message: "Password reset code sent to your email",
  };
};

export const resetPassword = async (
  email: string,
  code: string | number,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new ApiError("Invalid reset request", 400);
  }

  if (user.passwordResetAttempts >= 5) {
    throw new ApiError(
      "Too many invalid attempts. Please request a new reset code.",
      400,
    );
  }

  if (!user.passwordResetCode || !user.passwordResetExpires) {
    throw new ApiError("Invalid reset request", 400);
  }

  if (new Date() > user.passwordResetExpires) {
    throw new ApiError(
      "Reset code has expired. Please request a new one.",
      400,
    );
  }

  const codeStr = String(code).trim();

  if (!verifyCodeHash(codeStr, user.passwordResetCode)) {
    const attempts = user.passwordResetAttempts + 1;
    const exhausted = attempts >= 5;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetAttempts: attempts,
        ...(exhausted && {
          passwordResetCode: null,
          passwordResetExpires: null,
        }),
      },
    });

    throw new ApiError(
      exhausted
        ? "Too many invalid attempts. Please request a new reset code."
        : "Invalid reset code",
      400,
    );
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashedPassword,
      passwordResetCode: null,
      passwordResetExpires: null,
      passwordResetAttempts: 0,
    },
  });

  if (process.env.NODE_ENV === "development") {
    console.log("Password reset successful:", user.email);
  }

  return {
    status: "success",
    message:
      "Password reset successful. You can now login with your new password.",
  };
};
