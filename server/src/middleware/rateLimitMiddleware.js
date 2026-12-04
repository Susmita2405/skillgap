import rateLimit from "express-rate-limit";

const isProduction = process.env.NODE_ENV === "production";

/**
 * General API Limiter - Protects against broad request spam.
 * Does not block normal browsing or React development re-renders.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

/**
 * Login Limiter - Specifically for POST /api/auth/login.
 * Only counts failed login attempts (skipSuccessfulRequests: true).
 * Does not block GET /auth/me or logout.
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 10 : 100,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    console.warn("[AUTH] Rate limiter triggered: true (POST /auth/login from IP: " + req.ip + ")");
    res.status(429).json({
      success: false,
      message: "Too many failed login attempts. Please try again after 15 minutes."
    });
  }
});

/**
 * Forgot Password Limiter - Specifically for POST /api/auth/forgot-password.
 * Prevents email spam while allowing normal user workflow.
 */
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 5 : 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    console.warn("[AUTH] Rate limiter triggered: true (POST /auth/forgot-password from IP: " + req.ip + ")");
    res.status(429).json({
      success: false,
      message: "Too many password reset requests. Please try again later."
    });
  }
});

/**
 * OTP Verification Limiter - Specifically for POST /api/auth/verify-reset-code.
 * Protects against brute-force guessing of the 6-digit OTP code.
 */
export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 10 : 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    console.warn("[AUTH] Rate limiter triggered: true (POST /auth/verify-reset-code from IP: " + req.ip + ")");
    res.status(429).json({
      success: false,
      message: "Too many verification attempts. Please try again later."
    });
  }
});