import express from "express";

import {
  register,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  updateTargetRole
} from "../controllers/authController.js";

import {
  protect
} from "../middleware/authMiddleware.js";

import {
  validateRequired
} from "../middleware/validationMiddleware.js";

import {
  loginLimiter,
  forgotPasswordLimiter,
  otpVerifyLimiter
} from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

router.post(
  "/register",
  validateRequired([
    "name",
    "email",
    "password"
  ]),
  register
);

router.post(
  "/login",
  loginLimiter,
  validateRequired([
    "email",
    "password"
  ]),
  login
);

// Logout clears the auth cookie regardless of token status
router.post(
  "/logout",
  logout
);

router.get(
  "/me",
  protect,
  getCurrentUser
);

/* =========================================================
   FORGOT & RESET PASSWORD ROUTES
   ========================================================= */

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validateRequired(["email"]),
  forgotPassword
);

router.post(
  "/verify-reset-code",
  otpVerifyLimiter,
  validateRequired(["email", "code"]),
  verifyResetCode
);

router.post(
  "/reset-password",
  validateRequired(["email", "code", "newPassword", "confirmPassword"]),
  resetPassword
);

/* =========================================================
   TARGET ROLE ROUTES
   ========================================================= */

router.put(
  "/target-role",
  protect,
  updateTargetRole
);

router.put(
  "/custom-target-role",
  protect,
  updateTargetRole
);

export default router;