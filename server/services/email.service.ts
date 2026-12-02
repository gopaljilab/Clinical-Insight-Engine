import nodemailer, { type Transporter } from "nodemailer";
import { isEmailJsConfigured, sendViaEmailJs, sendViaResend } from "../email";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

class EmailService {
  private transporter: Transporter;

  constructor() {
    // For production, these should be configured via environment variables.
    // We'll fallback to a mock transport for development if not provided.
    const smtpHost = process.env.SMTP_HOST?.trim();
    const isPlaceholderHost =
      smtpHost && ["smtp.example.com", "smtp.ethereal.email"].includes(smtpHost.toLowerCase());

    if (smtpHost && !isPlaceholderHost && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(process.env.SMTP_PORT || "587", 10),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // Mock transport that just logs to console
      this.transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: "windows",
      });
    }
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      if (process.env.NODE_ENV === "production") {
        if (isEmailJsConfigured()) {
          const sent = await sendViaEmailJs(options);
          if (sent) {
            return;
          }
        } else if (process.env.RESEND_API_KEY?.trim()) {
          const sent = await sendViaResend(options);
          if (sent) {
            return;
          }
        }
      }

      const info = await this.transporter.sendMail({
        from:
          process.env.SMTP_FROM ||
          process.env.EMAIL_FROM ||
          '"Clinical Insight Engine" <noreply@example.com>',
        to: options.to,
        subject: options.subject,
        html: options.html,
      });

      // If using stream transport (mock), log the message
      if (info.message && typeof info.message.pipe === "function") {
        console.log(`[MOCK EMAIL SENT to ${options.to}] Subject: ${options.subject}`);
      } else {
        console.log(`Email sent to ${options.to}: ${info.messageId}`);
      }
    } catch (error) {
      console.error(`Failed to send email to ${options.to}:`, error);
    }
  }
}

export const emailService = new EmailService();
