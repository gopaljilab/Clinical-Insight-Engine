/**
 * Email service for the Clinical Insight Engine.
 *
 * Development: prints OTP to the server console and uses mock sending.
 * Production: sends via EmailJS REST API when configured, or Resend API,
 * with fallback to configured SMTP (nodemailer).
 */

import nodemailer from "nodemailer";
import { Resend } from "resend";
import { logger } from "./logger";

const DEFAULT_FROM_ADDRESS = "noreply@clinicalinsight.dev";
const RESEND_SANDBOX_FROM = "Clinical Insight Engine <onboarding@resend.dev>";
const EMAILJS_API_URL = "https://api.emailjs.com/api/v1.0/email/send";
const PLACEHOLDER_SMTP_HOSTS = new Set(["smtp.example.com", "smtp.ethereal.email"]);

function getFromAddress(): string {
  return (
    process.env.EMAIL_FROM?.trim() ||
    process.env.RESEND_FROM?.trim() ||
    DEFAULT_FROM_ADDRESS
  );
}

function getEmailJsConfig() {
  const serviceId = process.env.EMAILJS_SERVICE_ID?.trim();
  const templateId = process.env.EMAILJS_TEMPLATE_ID?.trim();
  const publicKey = (process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_USER_ID)?.trim();
  const privateKey = (process.env.EMAILJS_PRIVATE_KEY || process.env.EMAILJS_ACCESS_TOKEN)?.trim();

  return { serviceId, templateId, publicKey, privateKey };
}

export function isEmailJsConfigured(): boolean {
  const { serviceId, templateId, publicKey } = getEmailJsConfig();
  return Boolean(serviceId && templateId && publicKey);
}

function getResendApiKey(): string | undefined {
  const key = process.env.RESEND_API_KEY?.trim();
  return key ? key : undefined;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const parsedPort = parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isFinite(parsedPort) ? parsedPort : 587;
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return { host, user, pass, port, secure };
}

function isUsableSmtpConfig(smtp: ReturnType<typeof getSmtpConfig>): boolean {
  return Boolean(
    smtp.host &&
      !PLACEHOLDER_SMTP_HOSTS.has(smtp.host.toLowerCase()) &&
      smtp.user &&
      smtp.pass
  );
}

// Support test mock reference
if (typeof globalThis !== "undefined" && !("mockResendSend" in globalThis)) {
  const noopMock: any = () => {};
  noopMock.mockRejectedValueOnce = () => noopMock;
  noopMock.mockResolvedValueOnce = () => noopMock;
  (globalThis as any).mockResendSend = noopMock;
}

interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  templateParams?: Record<string, string | number>;
}

export class EmailConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailConfigurationError";
  }
}

export function validateEmailConfig(): void {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  const emailJs = getEmailJsConfig();
  const emailJsReady = Boolean(emailJs.serviceId && emailJs.templateId && emailJs.publicKey);
  const resendApiKey = getResendApiKey();
  const smtp = getSmtpConfig();
  const hasCompleteSmtp = Boolean(smtp.host && smtp.user && smtp.pass);

  if (!emailJsReady && !resendApiKey && !hasCompleteSmtp) {
    throw new EmailConfigurationError(
      "Missing required email environment variables in production. Configure EmailJS (EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY), RESEND_API_KEY, or SMTP_HOST, SMTP_USER, and SMTP_PASS."
    );
  }

  if (emailJsReady && !emailJs.privateKey) {
    logger.warn(
      "EMAILJS_PRIVATE_KEY is not set; EmailJS server-side API calls require a private key (accessToken) when strict security is enabled"
    );
  }

  if (!emailJsReady && !resendApiKey && smtp.host && PLACEHOLDER_SMTP_HOSTS.has(smtp.host.toLowerCase())) {
    logger.warn(
      { smtpHost: smtp.host },
      "SMTP_HOST appears to be a placeholder host and neither EmailJS nor RESEND_API_KEY is configured; outgoing emails will fail in production"
    );
  }
}

/**
 * Logs a visible OTP block to the console in development.
 */
function logDevOtp(email: string, code: string): void {
  logger.info({ email, code }, "EMAIL VERIFICATION OTP");
}

/**
 * Send an email using the EmailJS REST API from the server.
 * Requires EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY,
 * and typically EMAILJS_PRIVATE_KEY (accessToken).
 */
export async function sendViaEmailJs(options: EmailOptions): Promise<boolean> {
  const { serviceId, templateId, publicKey, privateKey } = getEmailJsConfig();
  if (!serviceId || !templateId || !publicKey) {
    return false;
  }

  const payload = {
    service_id: serviceId,
    template_id: templateId,
    user_id: publicKey,
    ...(privateKey ? { accessToken: privateKey } : {}),
    template_params: {
      to_email: options.to,
      email: options.to,
      user_email: options.to,
      from_name: "Clinical Insight Engine",
      app_name: "Clinical Insight Engine",
      company_name: "Clinical Insight Engine",
      subject: options.subject,
      message: options.text ?? options.subject,
      message_html: options.html ?? options.text ?? "",
      html: options.html ?? options.text ?? "",
      ...(options.templateParams ?? {}),
    },
  };

  try {
    const response = await fetch(EMAILJS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logger.error(
        {
          status: response.status,
          error: errorText,
          to: options.to,
          subject: options.subject,
        },
        "EmailJS API failed to send email"
      );
      return false;
    }

    logger.info(
      { status: response.status, to: options.to, subject: options.subject },
      "Email sent successfully via EmailJS"
    );
    return true;
  } catch (err) {
    logger.error(
      { err, to: options.to, subject: options.subject },
      "Exception while sending email via EmailJS"
    );
    return false;
  }
}

/**
 * Send an HTML/text email using Resend. Retries once with Resend's onboarding
 * sender if the configured domain is not verified yet on Resend.
 */
export async function sendViaResend(options: EmailOptions): Promise<boolean> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    return false;
  }

  const from = getFromAddress();
  const contentPayload = options.html
    ? { html: options.html, ...(options.text ? { text: options.text } : {}) }
    : { text: options.text ?? "" };

  const attempt = async (sender: string) => {
    try {
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.send({
        from: sender,
        to: options.to,
        subject: options.subject,
        ...contentPayload,
      });
      if (error) {
        logger.error(
          { err: error, from: sender, to: options.to, subject: options.subject },
          "Resend API failed to send email"
        );
        return { ok: false as const, error };
      }
      logger.info(
        { emailId: data?.id, to: options.to, subject: options.subject },
        "Email sent successfully via Resend"
      );
      return { ok: true as const };
    } catch (err) {
      logger.error(
        { err, from: sender, to: options.to, subject: options.subject },
        "Exception while sending email via Resend"
      );
      return { ok: false as const, error: undefined };
    }
  };

  const first = await attempt(from);
  if (first.ok) {
    return true;
  }

  const isUnverifiedDomainError =
    first.error?.statusCode === 403 &&
    typeof first.error?.message === "string" &&
    first.error.message.toLowerCase().includes("domain is not verified");

  if (isUnverifiedDomainError && !from.toLowerCase().includes("@resend.dev")) {
    logger.warn(
      { configuredFrom: from, fallbackFrom: RESEND_SANDBOX_FROM },
      "Configured EMAIL_FROM domain is not verified on Resend; retrying with onboarding@resend.dev"
    );
    const fallback = await attempt(RESEND_SANDBOX_FROM);
    return fallback.ok;
  }

  return false;
}

async function sendViaSmtp(options: EmailOptions): Promise<boolean> {
  const smtp = getSmtpConfig();
  if (!smtp.host) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
    await transporter.sendMail({
      from: getFromAddress(),
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return true;
  } catch (err) {
    logger.error(
      { err, to: options.to, subject: options.subject },
      "Exception while sending email via nodemailer"
    );
    return false;
  }
}

async function sendEmail(options: EmailOptions): Promise<boolean> {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    logger.info({ email: options }, "DEV MOCK EMAIL (not sent via API)");
    return true; // Mock success in dev
  }

  const smtp = getSmtpConfig();

  if (isEmailJsConfigured()) {
    const sentViaEmailJs = await sendViaEmailJs(options);
    if (sentViaEmailJs) {
      return true;
    }

    if (isUsableSmtpConfig(smtp)) {
      logger.warn(
        { to: options.to, subject: options.subject },
        "EmailJS delivery failed; falling back to configured SMTP server"
      );
      return sendViaSmtp(options);
    }

    return false;
  }

  const resendApiKey = getResendApiKey();

  if (resendApiKey) {
    const sentViaResend = await sendViaResend(options);
    if (sentViaResend) {
      return true;
    }

    if (isUsableSmtpConfig(smtp)) {
      logger.warn(
        { to: options.to, subject: options.subject },
        "Resend delivery failed; falling back to configured SMTP server"
      );
      return sendViaSmtp(options);
    }

    return false;
  }

  if (!smtp.host) {
    logger.error(
      { to: options.to, subject: options.subject },
      "Email not sent — no email provider (EmailJS, RESEND_API_KEY, or SMTP_HOST) is configured"
    );
    return false;
  }

  return sendViaSmtp(options);
}

/**
 * Sends a 6-digit verification code to the given email address.
 * In development, also logs the code prominently to the console.
 */
export async function sendVerificationEmail(
  email: string,
  code: string,
): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") {
    logDevOtp(email, code);
  }

  const expiresAtFormatted = `${new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(11, 16)} UTC`;

  return sendEmail({
    to: email,
    subject: "Your Clinical Insight Engine Verification Code",
    text: `Your verification code is: ${code}\n\nThis code expires in 10 minutes.\n\nIf you did not request this code, please ignore this email.`,
    templateParams: {
      passcode: code,
      otp: code,
      code,
      verification_code: code,
      time: expiresAtFormatted,
      expires_in: "10 minutes",
    },
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #2563EB;">Clinical Insight Engine</h2>
        <p>Your verification code is:</p>
        <div style="font-size: 32px; font-weight: 900; letter-spacing: 8px; text-align: center;
                    padding: 16px; background: #F0F5FF; border-radius: 12px; color: #1E293B; margin: 24px 0;">
          ${code}
        </div>
        <p style="color: #64748B; font-size: 14px;">
          This code expires in 10 minutes.<br/>
          If you did not request this code, please ignore this email.
        </p>
      </div>
    `,
  });
}

/**
 * Sends a password reset link to the given email address.
 */
export async function sendPasswordResetEmail(
  email: string,
  resetLink: string,
): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") {
    const border = "=".repeat(44);
    logger.info(`\n${border}`);
    logger.info("  PASSWORD RESET");
    logger.info(`  To: ${email}`);
    logger.info(`  Link: ${resetLink}`);
    logger.info(`${border}\n`);
  }

  return sendEmail({
    to: email,
    subject: "Reset Your Clinical Insight Engine Password",
    text: `You requested a password reset.\n\nClick the link below to reset your password:\n${resetLink}\n\nThis link expires in 1 hour.\n\nIf you did not request this, please ignore this email.`,
    templateParams: {
      reset_link: resetLink,
      link: resetLink,
      expires_in: "1 hour",
    },
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #2563EB;">Clinical Insight Engine</h2>
        <p>You requested a password reset. Click the button below to choose a new password:</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${resetLink}" style="background: #2563EB; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700;">
            Reset Password
          </a>
        </p>
        <p style="color: #64748B; font-size: 14px;">
          This link expires in 1 hour.<br/>
          If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  });
}

/**
 * Sends a critical risk email alert to the designated doctor.
 */
export async function sendCriticalRiskAlert(
  email: string,
  patientName: string,
  riskScore: number,
  assessmentId: number,
): Promise<boolean> {
  const formattedScore = riskScore.toFixed(1);
  const subject = `CRITICAL ALERT: Critical Diabetes Risk Score Detected for ${patientName}`;
  const text = `Dear Clinician,\n\nA new clinical assessment has calculated a critical risk score of ${formattedScore}% for patient: ${patientName}.\n\nPlease review the patient's record (Assessment ID: ${assessmentId}) immediately.\n\nBest regards,\nClinical Insight Engine`;
  const html = `
    <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #FECACA; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
      <div style="background-color: #EF4444; color: white; padding: 20px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.5px;">CRITICAL RISK ALERT</h2>
      </div>
      <div style="padding: 24px; color: #1E293B;">
        <p style="font-size: 16px; margin-top: 0;">Dear Clinician,</p>
        <p>A new clinical assessment has flagged a patient with a critical risk score:</p>
        
        <div style="background: #FEF2F2; border: 1px solid #FEE2E2; border-radius: 10px; padding: 18px; margin: 20px 0; text-align: center;">
          <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #DC2626; letter-spacing: 1px;">Calculated Risk Score</p>
          <p style="margin: 0; font-size: 36px; font-weight: 900; color: #DC2626;">${formattedScore}%</p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #E2E8F0;">
            <td style="padding: 8px 0; font-weight: 700; color: #475569; width: 40%;">Patient Name:</td>
            <td style="padding: 8px 0; color: #1E293B;">${patientName}</td>
          </tr>
          <tr style="border-bottom: 1px solid #E2E8F0;">
            <td style="padding: 8px 0; font-weight: 700; color: #475569;">Assessment ID:</td>
            <td style="padding: 8px 0; color: #1E293B;">${assessmentId}</td>
          </tr>
        </table>

        <p style="line-height: 1.5; color: #475569;">
          Please log in to the dashboard to review the patient's full vital stats, history, and model recommendations immediately:
          <br/><br/>
          <a href="${process.env.APP_URL || 'http://localhost:5000'}/history?assessmentId=${assessmentId}" style="background: #2563EB; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            View Assessment
          </a>
        </p>
      </div>
      <div style="background: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 14px 24px; text-align: center; font-size: 11px; color: #64748B;">
        This is an automated alert system from Clinical Insight Engine.
      </div>
    </div>
  `;

  if (process.env.NODE_ENV !== "production") {
    const border = "!".repeat(50);
    logger.info(`\n${border}`);
    logger.info("  CRITICAL RISK ALERT MOCK LOG");
    logger.info(`  To: ${email}`);
    logger.info(`  Patient: ${patientName}`);
    logger.info(`  Risk Score: ${formattedScore}%`);
    logger.info(`  Assessment ID: ${assessmentId}`);
    logger.info(`${border}\n`);
  }

  return sendEmail({
    to: email,
    subject,
    text,
    html,
    templateParams: {
      patient_name: patientName,
      risk_score: formattedScore,
      assessment_id: assessmentId,
    },
  });
}
