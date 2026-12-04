import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  KeyRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

import { authApi } from "../../services/api.js";
import PasswordRequirements, {
  isPasswordStrong
} from "../../components/auth/PasswordRequirements.jsx";

const isValidEmailFormat = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
};

export default function ForgotPassword() {
  const navigate = useNavigate();

  // Step 1: "email", Step 2: "otp", Step 3: "newPassword", Step 4: "success"
  const [step, setStep] = useState("email");

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  // Resend cooldown timer in seconds
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  /* =========================================================
     STEP 1: SEND VERIFICATION CODE
     ========================================================= */
  const handleSendCode = async (e) => {
    e?.preventDefault();
    setError("");
    setInfoMessage("");

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!isValidEmailFormat(cleanEmail)) {
      setError("Please enter a valid email address (e.g., student@example.com).");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(cleanEmail);
      setInfoMessage(
        res.message || "A 6-digit verification code has been sent to your email."
      );
      setStep("otp");
      setResendCooldown(60);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send verification code. Please check your email and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     STEP 2: RESEND CODE
     ========================================================= */
  const handleResendCode = async () => {
    if (resendCooldown > 0 || loading) return;
    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      const res = await authApi.forgotPassword(email.trim());
      setInfoMessage(res.message || "A new verification code has been sent to your email.");
      setResendCooldown(60);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to resend code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     STEP 2: VERIFY CODE
     ========================================================= */
  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    setError("");
    setInfoMessage("");

    const cleanCode = code.trim();
    if (!cleanCode || cleanCode.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      await authApi.verifyResetCode({
        email: email.trim(),
        code: cleanCode
      });
      setStep("newPassword");
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid or expired code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     STEP 3: RESET PASSWORD
     ========================================================= */
  const handleResetPassword = async (e) => {
    e?.preventDefault();
    setError("");

    if (!isPasswordStrong(newPassword)) {
      setError("Please ensure your new password meets all strong password requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword
      });
      setStep("success");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white flex items-center justify-center">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-8 block text-center text-xl font-bold tracking-tight"
        >
          Student<span className="text-blue-500">Career</span>
        </Link>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8 backdrop-blur-xl">
          {/* HEADER */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              {step === "email" && "Forgot Password?"}
              {step === "otp" && "Verify Your Email"}
              {step === "newPassword" && "Create New Password"}
              {step === "success" && "Password Reset Successful"}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {step === "email" &&
                "Enter your registered email address and we'll send you a 6-digit verification code."}
              {step === "otp" &&
                `Enter the 6-digit verification code sent to ${email}.`}
              {step === "newPassword" &&
                "Choose a strong password that you haven't used before."}
              {step === "success" &&
                "Your password has been updated. You can now log in securely."}
            </p>
          </div>

          {/* ERROR ALERT */}
          {error && (
            <div className="mb-5 flex gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-300">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* INFO ALERT */}
          {infoMessage && (
            <div className="mb-5 flex gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3.5 text-sm text-blue-300">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-400" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* SCREEN 1: ENTER EMAIL */}
          {step === "email" && (
            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Registered Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? "Sending Code..." : "Send Verification Code"}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to Login
                </Link>
              </div>
            </form>
          )}

          {/* SCREEN 2: ENTER OTP */}
          {step === "otp" && (
            <form onSubmit={handleVerifyCode} className="space-y-5">
              <div>
                <label
                  htmlFor="reset-code"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  6-Digit Verification Code
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    placeholder="482913"
                    required
                    className="w-full text-center tracking-[0.35em] font-mono text-xl rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Code expires in 10 minutes.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || code.trim().length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify Code"}
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* RESEND BUTTON & COOLDOWN */}
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  className="text-slate-400 hover:text-white transition inline-flex items-center gap-1"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change Email
                </button>

                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || loading}
                  className={`inline-flex items-center gap-1 transition ${
                    resendCooldown > 0
                      ? "text-slate-600 cursor-not-allowed"
                      : "text-blue-400 hover:text-blue-300 font-semibold"
                  }`}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : "Resend Code"}
                </button>
              </div>
            </form>
          )}

          {/* SCREEN 3: CREATE NEW PASSWORD */}
          {step === "newPassword" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-1.5 block text-sm font-medium text-slate-300"
                >
                  New Password
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-11 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* REAL-TIME PASSWORD CHECKLIST */}
              <PasswordRequirements password={newPassword} />

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-medium text-slate-300"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-11 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? "Resetting Password..." : "Reset Password"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* SCREEN 4: SUCCESS CONFIRMATION */}
          {step === "success" && (
            <div className="text-center py-4 space-y-6">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">
                  Password Successfully Changed
                </h2>
                <p className="text-sm text-slate-400">
                  Your password has been securely updated. You can now log in using your new credentials.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/login")}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
