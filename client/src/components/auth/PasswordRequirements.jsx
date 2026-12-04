import React from "react";
import { Check, X } from "lucide-react";

export const checkPasswordRules = (password = "") => {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)
  };
};

export const isPasswordStrong = (password = "") => {
  const rules = checkPasswordRules(password);
  return (
    rules.minLength &&
    rules.hasUpper &&
    rules.hasLower &&
    rules.hasNumber &&
    rules.hasSpecial
  );
};

export default function PasswordRequirements({ password = "" }) {
  const rules = checkPasswordRules(password);

  const items = [
    { label: "8+ characters", met: rules.minLength },
    { label: "At least 1 uppercase letter (A-Z)", met: rules.hasUpper },
    { label: "At least 1 lowercase letter (a-z)", met: rules.hasLower },
    { label: "At least 1 number (0-9)", met: rules.hasNumber },
    { label: "At least 1 special character (!@#$%^&*)", met: rules.hasSpecial }
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300">
      <p className="font-semibold text-slate-200 mb-2">Password must contain:</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`flex items-center gap-1.5 transition-colors ${
              item.met ? "text-emerald-400 font-medium" : "text-slate-400"
            }`}
          >
            {item.met ? (
              <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
            ) : (
              <span className="h-3.5 w-3.5 flex items-center justify-center text-slate-600 font-bold text-[10px]">
                •
              </span>
            )}
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
