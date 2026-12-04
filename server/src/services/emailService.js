import nodemailer from "nodemailer";

/**
 * Creates and returns the Nodemailer transporter if email credentials exist.
 */
const getTransporter = () => {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT) || 587;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASSWORD;
  const secure = process.env.EMAIL_SECURE === "true" || port === 465;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host: host || "smtp.gmail.com",
    port,
    secure,
    auth: {
      user,
      pass
    },
    // Useful for local testing with self-signed certs
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === "production"
    }
  });
};

/**
 * Sends a 6-digit password reset verification code email.
 * @param {string} toEmail - Recipient email address
 * @param {string} recipientName - Recipient name
 * @param {string} otpCode - 6-digit OTP code
 */
export const sendPasswordResetOtpEmail = async (toEmail, recipientName, otpCode) => {
  const transporter = getTransporter();
  const fromAddress =
    process.env.EMAIL_FROM ||
    (process.env.EMAIL_USER
      ? `"SkillPath Career Planner" <${process.env.EMAIL_USER}>`
      : `"SkillPath Support" <noreply@skillpath.local>`);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f19; color: #e2e8f0; margin: 0; padding: 24px; }
        .container { max-width: 540px; margin: 0 auto; background: #111827; border: 1px solid #1f2937; border-radius: 16px; padding: 32px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
        .header { text-align: center; margin-bottom: 24px; }
        .brand { font-size: 24px; font-weight: 800; color: #3b82f6; text-decoration: none; }
        .brand span { color: #ffffff; }
        h2 { color: #f8fafc; font-size: 20px; font-weight: 700; margin-top: 0; }
        p { color: #94a3b8; font-size: 15px; line-height: 1.6; }
        .code-box { background: #1e293b; border: 2px dashed #3b82f6; border-radius: 12px; padding: 20px; text-align: center; margin: 28px 0; }
        .code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #60a5fa; font-family: 'Courier New', monospace; }
        .expiry { color: #f59e0b; font-size: 13px; font-weight: 600; margin-top: 8px; }
        .footer { font-size: 12px; color: #64748b; text-align: center; margin-top: 32px; border-top: 1px solid #1e293b; padding-top: 16px; }
        .alert { background: rgba(239, 68, 68, 0.1); border-left: 4px solid #ef4444; padding: 12px; border-radius: 4px; font-size: 13px; color: #fca5a5; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="brand"><span>Student</span>Career</div>
        </div>
        <h2>Password Reset Verification</h2>
        <p>Hello ${recipientName || "Student"},</p>
        <p>We received a request to reset your password for your SkillPath account. Use the verification code below to complete your password reset:</p>
        
        <div class="code-box">
          <div class="code">${otpCode}</div>
          <div class="expiry">Expires in 10 minutes (Single use only)</div>
        </div>

        <p>Enter this 6-digit code on the reset password screen to create a new strong password.</p>

        <div class="alert">
          If you did not request this password reset, please ignore this email. Your password will remain unchanged.
        </div>

        <div class="footer">
          &copy; ${new Date().getFullYear()} SkillPath / Student Career Planner. All rights reserved.
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `SkillPath Password Reset\n\nHello ${recipientName || "Student"},\n\nYour 6-digit verification code is: ${otpCode}\n\nThis code is valid for 10 minutes and can only be used once.\nIf you did not request this, please ignore this email.`;

  if (!transporter) {
    // In development without configured SMTP, log safely to the console
    console.log("\n=======================================================");
    console.log("📨 [EMAIL SERVICE - DEV CONSOLE FALLBACK]");
    console.log(`To: ${toEmail}`);
    console.log(`Recipient: ${recipientName}`);
    console.log(`Subject: SkillPath Password Reset Verification Code`);
    console.log(`🔑 Verification Code (OTP): [ ${otpCode} ]`);
    console.log(`⏰ Expiration: 10 minutes`);
    console.log("ℹ️  To send real emails, configure EMAIL_USER & EMAIL_PASSWORD in server/.env");
    console.log("=======================================================\n");
    return { success: true, mode: "console" };
  }

  try {
    const info = await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: "SkillPath - Password Reset Verification Code",
      text: textContent,
      html: htmlContent
    });

    console.log(`[EmailService] OTP email sent successfully to ${toEmail}. MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId, mode: "smtp" };
  } catch (error) {
    console.error(`[EmailService] Failed to send email via SMTP to ${toEmail}:`, error.message);

    // Fallback log so dev workflow is never blocked
    console.log("\n=======================================================");
    console.log("⚠️ [EMAIL SERVICE - SMTP ERROR FALLBACK]");
    console.log(`To: ${toEmail}`);
    console.log(`🔑 Verification Code (OTP): [ ${otpCode} ]`);
    console.log("=======================================================\n");

    return { success: false, error: error.message, mode: "error-fallback" };
  }
};
