import crypto from "crypto";
import bcrypt from "bcryptjs";

import {
  generateToken,
  setAuthCookie,
  clearAuthCookie
} from "../utils/auth.js";

import User from "../models/User.js";
import Role from "../models/Role.js";
import { recalculateAndSaveSkillGap } from "../services/skillGapService.js";
import { isValidEmail, validateStrongPassword } from "../utils/validation.js";
import { sendPasswordResetOtpEmail } from "../services/emailService.js";

/* =========================================================
   REGISTER
   ========================================================= */

export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword
    } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required."
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters."
      });
    }

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    // Optional confirmPassword check if provided from client
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match."
      });
    }

    // Strong password validation
    const passwordCheck = validateStrongPassword(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.resetPasswordOtp;
    delete safeUser.resetPasswordExpires;

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: safeUser
    });

  } catch (error) {
    console.error("Register error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again."
    });
  }
};


/* =========================================================
   LOGIN
   ========================================================= */

export const login = async (req, res) => {
  try {
    const {
      email,
      password
    } = req.body;

    if (!email || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required."
      });
    }

    if (!password || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Password is required."
      });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Look up existing user
    const user = await User.findOne({
      email: normalizedEmail
    })
      .select("+password")
      .populate("targetRole");

    // Strictly reject unknown emails - DO NOT create an account!
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please check your email or create an account."
      });
    }

    // Compare password with bcrypt
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password."
      });
    }

    // Update lastLoginAt on successful login only
    user.lastLoginAt = new Date();
    await user.save();

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.resetPasswordOtp;
    delete safeUser.resetPasswordExpires;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: safeUser
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again."
    });
  }
};


/* =========================================================
   LOGOUT
   ========================================================= */

export const logout = async (req, res) => {
  try {
    clearAuthCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logout successful"
    });

  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Logout failed"
    });
  }
};


/* =========================================================
   GET CURRENT USER
   ========================================================= */

export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("targetRole")
      .select("-password -resetPasswordOtp -resetPasswordExpires");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to get current user"
    });
  }
};


/* =========================================================
   FORGOT PASSWORD - REQUEST OTP
   ========================================================= */

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail
    }).select("+resetPasswordOtp +resetPasswordExpires +resetPasswordAttempts +resetPasswordLastSent");

    // Generic response if account doesn't exist - never reveal and NEVER create account!
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists with this email, a verification code has been sent."
      });
    }

    // Cooldown: prevent spamming OTP requests (60 seconds)
    const now = Date.now();
    if (user.resetPasswordLastSent && now - user.resetPasswordLastSent.getTime() < 60 * 1000) {
      const waitSeconds = Math.ceil((60 * 1000 - (now - user.resetPasswordLastSent.getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another verification code.`
      });
    }

    // Generate secure 6-digit random code
    const rawOtp = crypto.randomInt(100000, 999999).toString();

    // Hash the OTP with SHA-256 before saving to database
    const hashedOtp = crypto.createHash("sha256").update(rawOtp).digest("hex");

    // Store in User document with 10-minute validity
    user.resetPasswordOtp = hashedOtp;
    user.resetPasswordExpires = new Date(now + 10 * 60 * 1000);
    user.resetPasswordAttempts = 0;
    user.resetPasswordLastSent = new Date(now);
    await user.save();

    // Send code via email service
    await sendPasswordResetOtpEmail(user.email, user.name, rawOtp);

    return res.status(200).json({
      success: true,
      message: "If an account exists with this email, a verification code has been sent."
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request. Please try again."
    });
  }
};


/* =========================================================
   VERIFY RESET CODE (OTP)
   ========================================================= */

export const verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    if (!code || String(code).trim().length !== 6) {
      return res.status(400).json({
        success: false,
        message: "Please enter the 6-digit verification code."
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail
    }).select("+resetPasswordOtp +resetPasswordExpires +resetPasswordAttempts");

    if (!user || !user.resetPasswordOtp || !user.resetPasswordExpires) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code."
      });
    }

    // Check expiration (10 minutes)
    if (user.resetPasswordExpires.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new code."
      });
    }

    // Check attempts limit (max 5 failed attempts)
    if (user.resetPasswordAttempts >= 5) {
      user.resetPasswordOtp = null;
      user.resetPasswordExpires = null;
      await user.save();

      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please request a new verification code."
      });
    }

    // Compare hashed code
    const enteredHashed = crypto.createHash("sha256").update(String(code).trim()).digest("hex");

    if (enteredHashed !== user.resetPasswordOtp) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
      await user.save();

      const remaining = 5 - user.resetPasswordAttempts;
      return res.status(400).json({
        success: false,
        message: remaining > 0
          ? `Incorrect verification code. ${remaining} attempts remaining.`
          : "Too many incorrect attempts. Please request a new verification code."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Verification code confirmed. You can now set your new password."
    });

  } catch (error) {
    console.error("Verify reset code error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify code. Please try again."
    });
  }
};


/* =========================================================
   RESET PASSWORD
   ========================================================= */

export const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword, confirmPassword } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    if (!code || String(code).trim().length !== 6) {
      return res.status(400).json({
        success: false,
        message: "Please provide the 6-digit verification code."
      });
    }

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide both new password and confirmation."
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match."
      });
    }

    // Strong password validation
    const passwordCheck = validateStrongPassword(newPassword);
    if (!passwordCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail
    }).select("+password +resetPasswordOtp +resetPasswordExpires +resetPasswordAttempts");

    if (!user || !user.resetPasswordOtp || !user.resetPasswordExpires) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification session. Please request a new code."
      });
    }

    if (user.resetPasswordExpires.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new code."
      });
    }

    // Re-verify code securely
    const enteredHashed = crypto.createHash("sha256").update(String(code).trim()).digest("hex");
    if (enteredHashed !== user.resetPasswordOtp) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code."
      });
    }

    // Hash new password using bcrypt
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedPassword;

    // Invalidate OTP immediately so it can never be reused
    user.resetPasswordOtp = null;
    user.resetPasswordExpires = null;
    user.resetPasswordAttempts = 0;
    user.resetPasswordLastSent = null;

    await user.save();

    // Clear any active auth cookie to enforce re-login
    clearAuthCookie(res);

    return res.status(200).json({
      success: true,
      message: "Password reset successful. You can now log in using your new password."
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again."
    });
  }
};


/* =========================================================
   UPDATE TARGET ROLE
   ========================================================= */

export const updateTargetRole = async (req, res) => {
  try {
    const { targetRole, customRole } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    /*
     * PREDEFINED ROLE
     */
    if (targetRole) {
      const role = await Role.findById(targetRole);

      if (!role || !role.isActive) {
        return res.status(404).json({
          success: false,
          message: "Selected target role not found"
        });
      }

      user.targetRole = role._id;
      user.customTargetRole = "";
      await user.save();

      const skillGap = await recalculateAndSaveSkillGap(user._id, role.slug || role.name);

      const updatedUser = await User.findById(user._id)
        .populate("targetRole")
        .select("-password -resetPasswordOtp -resetPasswordExpires");

      return res.status(200).json({
        success: true,
        message: "Target role updated successfully",
        user: updatedUser,
        skillGap
      });
    }

    /*
     * CUSTOM ROLE
     */
    if (customRole) {
      const cleanedRole = customRole.trim();

      if (!cleanedRole) {
        return res.status(400).json({
          success: false,
          message: "Custom career role cannot be empty"
        });
      }

      if (cleanedRole.length > 80) {
        return res.status(400).json({
          success: false,
          message: "Custom career role must be 80 characters or less"
        });
      }

      user.targetRole = null;
      user.customTargetRole = cleanedRole;
      await user.save();

      const skillGap = await recalculateAndSaveSkillGap(user._id, cleanedRole);

      const updatedUser = await User.findById(user._id)
        .populate("targetRole")
        .select("-password -resetPasswordOtp -resetPasswordExpires");

      return res.status(200).json({
        success: true,
        message: "Custom target role saved successfully",
        user: updatedUser,
        skillGap
      });
    }

    return res.status(400).json({
      success: false,
      message: "Target role or custom role is required"
    });

  } catch (error) {
    console.error("Update target role error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update target career"
    });
  }
};