/**
 * Validation utilities for SkillPath Authentication
 */

/**
 * Validates email format according to standard email rules.
 * Rejects invalid patterns like 'user', 'user@', '@gmail.com', 'user@gmail', 'user..test@gmail.com'
 * @param {string} email
 * @returns {boolean}
 */
export const isValidEmail = (email) => {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 150) return false;

  // RFC 5322 compatible pattern that ensures a standard user@domain.tld structure
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(trimmed)) return false;

  // Disallow consecutive dots
  if (trimmed.includes("..")) return false;

  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;

  const [localPart, domain] = parts;
  if (!localPart || !domain) return false;
  if (localPart.startsWith(".") || localPart.endsWith(".")) return false;

  const domainParts = domain.split(".");
  if (domainParts.length < 2) return false;

  // Ensure top-level domain (TLD) is at least 2 characters and only letters
  const tld = domainParts[domainParts.length - 1];
  if (!tld || tld.length < 2 || !/^[a-zA-Z]+$/.test(tld)) return false;

  return true;
};

/**
 * Validates strong password requirements:
 * - Minimum 8 characters
 * - At least 1 uppercase letter (A-Z)
 * - At least 1 lowercase letter (a-z)
 * - At least 1 number (0-9)
 * - At least 1 special character (!@#$%^&* etc.)
 * @param {string} password
 * @returns {{ isValid: boolean, message?: string }}
 */
export const validateStrongPassword = (password) => {
  if (typeof password !== "string" || !password) {
    return {
      isValid: false,
      message: "Password is required."
    };
  }

  if (password.length < 8) {
    return {
      isValid: false,
      message: "Password must contain at least 8 characters."
    };
  }

  if (password.length > 128) {
    return {
      isValid: false,
      message: "Password must not exceed 128 characters."
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least 1 uppercase letter (A-Z)."
    };
  }

  if (!/[a-z]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least 1 lowercase letter (a-z)."
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least 1 number (0-9)."
    };
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least 1 special character (e.g. ! @ # $ % ^ & *)."
    };
  }

  return { isValid: true };
};
