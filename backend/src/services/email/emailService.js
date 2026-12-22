import axios from 'axios';
import { config } from '../../config/env.js';

export const isEmailConfigured = () => Boolean(config.email.resendApiKey);

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isEmailConfigured()) {
    if (!config.isProd) {
      console.log(`[EmailService] Dev mode — password reset link for ${to}: ${resetUrl}`);
    } else {
      console.warn('[EmailService] RESEND_API_KEY not configured; password reset email was not sent.');
    }
    return { sent: false };
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 16px;">
      <h2 style="color: #166534; margin-top: 0;">AgriCare AI — Reset Your Password</h2>
      <p style="color: #374151; font-size: 14px;">Hi ${name || 'Farmer'},</p>
      <p style="color: #374151; font-size: 14px; line-height: 1.5;">
        We received a request to reset your password. Click the button below to choose a new password.
        This link expires in <strong>30 minutes</strong>.
      </p>
      <div style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 14px;">
          Reset Password
        </a>
      </div>
      <p style="color: #6b7280; font-size: 12px; line-height: 1.5;">
        If you didn't request a password reset, you can safely ignore this email.
      </p>
    </div>
  `;

  await axios.post(
    'https://api.resend.com/emails',
    {
      from: config.email.from,
      to: [to],
      subject: 'AgriCare AI — Password Reset Instructions',
      html,
    },
    {
      headers: {
        Authorization: `Bearer ${config.email.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 12000,
    }
  );

  return { sent: true };
};
