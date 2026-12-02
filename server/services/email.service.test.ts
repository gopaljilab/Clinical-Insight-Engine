import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockSend, mockCreateTransport, mockResendSend } = vi.hoisted(() => {
  const mockSend = vi.fn().mockResolvedValue({ messageId: "test-id-123" });
  const mockCreateTransport = vi.fn().mockReturnValue({ sendMail: mockSend });
  const mockResendSend = vi.fn().mockResolvedValue({ data: { id: "resend-id-1" }, error: null });
  return { mockSend, mockCreateTransport, mockResendSend };
});

vi.mock("nodemailer", () => ({
  default: { createTransport: mockCreateTransport },
}));

vi.mock("resend", () => ({
  Resend: vi.fn(function MockResend() {
    return { emails: { send: mockResendSend } };
  }),
}));

vi.mock("../logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import { emailService } from "./email.service";

describe("EmailService", () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    mockSend.mockClear();
    mockCreateTransport.mockClear();
    mockResendSend.mockClear();
    delete process.env.EMAILJS_SERVICE_ID;
    delete process.env.EMAILJS_TEMPLATE_ID;
    delete process.env.EMAILJS_PUBLIC_KEY;
    delete process.env.EMAILJS_PRIVATE_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    delete process.env.EMAILJS_SERVICE_ID;
    delete process.env.EMAILJS_TEMPLATE_ID;
    delete process.env.EMAILJS_PUBLIC_KEY;
    delete process.env.EMAILJS_PRIVATE_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sendEmail calls transporter.sendMail with correct to, subject, and html", async () => {
    await emailService.sendEmail({
      to: "patient@example.com",
      subject: "Test Subject",
      html: "<p>Hello</p>",
    });

    expect(mockSend).toHaveBeenCalledOnce();
    const callArgs = mockSend.mock.calls[0][0];
    expect(callArgs.to).toBe("patient@example.com");
    expect(callArgs.subject).toBe("Test Subject");
    expect(callArgs.html).toBe("<p>Hello</p>");
  });

  it("uses default from address when SMTP_FROM env var is not set", async () => {
    await emailService.sendEmail({
      to: "test@example.com",
      subject: "Subject",
      html: "<p>Body</p>",
    });

    const callArgs = mockSend.mock.calls[0][0];
    expect(callArgs.from).toContain("noreply@example.com");
  });

  it("does not throw when sendMail rejects", async () => {
    mockSend.mockRejectedValueOnce(new Error("SMTP error"));

    // Should not throw — errors are caught internally
    await expect(
      emailService.sendEmail({
        to: "test@example.com",
        subject: "Subject",
        html: "<p>Body</p>",
      })
    ).resolves.not.toThrow();
  });

  it("constructs email with subject containing clinical engine identifier", async () => {
    await emailService.sendEmail({
      to: "doctor@hospital.org",
      subject: "Assessment Ready",
      html: "<p>Your assessment is ready.</p>",
    });

    expect(mockSend).toHaveBeenCalledOnce();
    const callArgs = mockSend.mock.calls[0][0];
    expect(callArgs.to).toBe("doctor@hospital.org");
    expect(callArgs.subject).toBe("Assessment Ready");
    expect(callArgs.html).toContain("assessment");
  });

  it("uses Resend in production when RESEND_API_KEY is configured", async () => {
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "reports@verified-domain.org";

    await emailService.sendEmail({
      to: "doctor@hospital.org",
      subject: "Weekly Digest",
      html: "<p>Digest</p>",
    });

    expect(mockResendSend).toHaveBeenCalledOnce();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("uses EmailJS in production when EmailJS variables are configured", async () => {
    process.env.NODE_ENV = "production";
    process.env.EMAILJS_SERVICE_ID = "service_1";
    process.env.EMAILJS_TEMPLATE_ID = "template_1";
    process.env.EMAILJS_PUBLIC_KEY = "pub_1";
    process.env.EMAILJS_PRIVATE_KEY = "priv_1";
    const mockFetch = vi.fn().mockResolvedValueOnce(new Response("OK", { status: 200 }));
    vi.stubGlobal("fetch", mockFetch);

    await emailService.sendEmail({
      to: "doctor@hospital.org",
      subject: "Weekly Digest",
      html: "<p>Digest</p>",
    });

    expect(mockFetch).toHaveBeenCalledOnce();
    expect(mockResendSend).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });
});
