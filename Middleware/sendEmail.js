const { Resend } = require("resend");
const logger = require("../config/logger");

let resendClient = null;
let cachedApiKey = null;

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY environment variable is not set");
  }
  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return resendClient;
}

function getFromAddress(from) {
  const sender = from || process.env.RESEND_FROM_EMAIL;
  if (!sender) {
    throw new Error("RESEND_FROM_EMAIL environment variable is not set");
  }
  return sender;
}

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

async function sendEmail({ to, subject, html, from }) {
  const resend = getResendClient();
  const { data, error } = await resend.emails.send({
    from: getFromAddress(from),
    to,
    subject,
    html,
  });

  if (error) {
    const err = new Error(error.message || "Failed to send email via Resend");
    err.name = error.name || "ResendError";
    err.statusCode = error.statusCode;
    err.body = error;
    throw err;
  }

  return data;
}

const passwordResetHtml = (name, otp) => `
  <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;">
    <h2>Password Reset</h2>
    <p>Hello, ${escapeHtml(name)}</p>
    <p>You have requested to reset your password. Please use the following verification code to complete the process:</p>
    <div style="background-color: #f4f4f4; padding: 10px; font-size: 24px; font-weight: bold; text-align: center; margin: 20px 0;">
      ${escapeHtml(otp)}
    </div>
    <p>This code will expire in 10 minutes.</p>
    <p>If you did not request this, please ignore this email or contact support if you have concerns.</p>
  </div>
`;

async function sendPasswordResetEmail(userEmail, userName, verificationCode) {
  try {
    return await sendEmail({
      to: userEmail,
      subject: "Reset Password Verification Code",
      html: passwordResetHtml(userName, verificationCode),
    });
  } catch (error) {
    logger.error("Error sending email in sendPasswordResetEmail", { error });
    throw error;
  }
}

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  escapeHtml,
};
