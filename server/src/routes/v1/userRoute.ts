import express from "express";
import * as authController from "../../controllers/authController.js";
import * as userController from "../../controllers/userController.js";
import { protect } from "../../middlewares/authMiddleware.js";
import {
  forgotPasswordLimiter,
  loginLimiter,
  registerLimiter,
  resendCodeLimiter,
  resetPasswordLimiter,
  verifyEmailLimiter,
} from "../../middlewares/rateLimitMiddleware.js";
import {
  changePasswordValidator,
  completeProfileValidator,
  createUserValidator,
  forgotPasswordValidator,
  loginUserValidator,
  resendCodeValidator,
  resetPasswordValidator,
  verifyEmailValidator,
} from "../../validators/userValidator.js";

const router = express.Router();

router
  .route("/register")
  .post(registerLimiter, createUserValidator, authController.register);

router
  .route("/login")
  .post(loginLimiter, loginUserValidator, authController.login);

router
  .route("/verify-email")
  .post(verifyEmailLimiter, verifyEmailValidator, authController.verifyEmail);

router
  .route("/resend-code")
  .post(resendCodeLimiter, resendCodeValidator, authController.resendCode);

router.get("/me", protect, authController.getMe);

router.route("/logout").post(protect, authController.logout);
router.route("/logout-all").post(protect, authController.logoutAll);
router.post("/refresh", authController.refresh);

router
  .route("/complete-profile")
  .post(protect, completeProfileValidator, userController.completeProfile);

router
  .route("/change-password")
  .put(protect, changePasswordValidator, userController.changePassword);

router
  .route("/forgot-password")
  .post(
    forgotPasswordValidator,
    forgotPasswordLimiter,
    authController.forgotPassword,
  );

router
  .route("/reset-password")
  .post(
    resetPasswordLimiter,
    resetPasswordValidator,
    authController.resetPassword,
  );

export default router;
