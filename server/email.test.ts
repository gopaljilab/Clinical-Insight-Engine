import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const { mockInfo, mockWarn, mockError, mockSend, mockResendEmailsSend } = vi.hoisted(() => ({
  mockInfo: vi.fn(),
  mockWarn: vi.fn(),
  mockError: vi.fn(),
  mockSend: vi.fn(),
  mockResendEmailsSend: vi.fn(),
}));

vi.mock("./logger", () => ({
  logger: {
    info: mockInfo,
    warn: mockWarn,
    error: mockError,
  },
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: mockSend,
    })),
  },
}));

vi.mock("resend", () => ({
  Resend: vi.fn(function MockResend() {
    return {
      emails: {
        send: mockResendEmailsSend,
      },
    };
  }),
}));

import {
  sendVerificationEmail,
  sendCriticalRiskAlert,
  validateEmailConfig,
  EmailConfigurationError,
} from "./email";

function clearEmailEnv() {
  delete process.env.EMAILJS_SERVICE_ID;
  delete process.env.EMAILJS_TEMPLATE_ID;
  delete process.env.EMAILJS_PUBLIC_KEY;
  delete process.env.EMAILJS_PRIVATE_KEY;
  delete process.env.EMAILJS_USER_ID;
  delete process.env.EMAILJS_ACCESS_TOKEN;
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
  delete process.env.EMAIL_FROM;
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_SECURE;
}

describe("sendVerificationEmail", () => {
  beforeEach(() => {
    mockInfo.mockClear();
    mockWarn.mockClear();
    mockError.mockClear();
    mockSend.mockReset();
    mockResendEmailsSend.mockReset();
    clearEmailEnv();
  });

  afterEach(() => {
    clearEmailEnv();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("does not log OTP in production mode", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    mockSend.mockRejectedValueOnce(new Error("No API key"));
    try {
      const sent = await sendVerificationEmail("test@example.com", "123456");
      expect(sent).toBe(false);
      const loggedOutput = mockInfo.mock.calls.map((call: any) => JSON.stringify(call)).join(" ");
      expect(loggedOutput).not.toContain("123456");
    } finally {
      process.env.NODE_ENV = originalEnv;
      delete process.env.SMTP_HOST;
    }
  });

  it("logs OTP in non-production mode", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      const sent = await sendVerificationEmail("test@example.com", "123456");
      expect(sent).toBe(true);
      const loggedOutput = mockInfo.mock.calls.map((call: any) => JSON.stringify(call)).join(" ");
      expect(loggedOutput).toContain("123456");
      expect(loggedOutput).toContain("EMAIL VERIFICATION OTP");
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("returns false in production when nodemailer fails", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.SMTP_HOST = "smtp.test.com";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASS = "pass";
    mockSend.mockRejectedValueOnce(new Error("SMTP auth failed"));

    try {
      const sent = await sendVerificationEmail("test@example.com", "123456");
      expect(sent).toBe(false);
      expect(mockSend).toHaveBeenCalledOnce();
    } finally {
      process.env.NODE_ENV = originalEnv;
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;
    }
  });

  it("returns true in production when nodemailer succeeds", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.SMTP_HOST = "smtp.test.com";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASS = "pass";
    mockSend.mockResolvedValueOnce({ messageId: "test-id" });

    try {
      const sent = await sendVerificationEmail("test@example.com", "123456");
      expect(sent).toBe(true);
      expect(mockSend).toHaveBeenCalledOnce();
    } finally {
      process.env.NODE_ENV = originalEnv;
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;
    }
  });

  it("sends via Resend in production when RESEND_API_KEY is configured even if SMTP_HOST is placeholder", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.EMAIL_FROM = "noreply@verified-clinic.org";
    process.env.SMTP_HOST = "smtp.example.com";
    mockResendEmailsSend.mockResolvedValueOnce({ data: { id: "email-123" }, error: null });

    try {
      const sent = await sendVerificationEmail("doctor@example.com", "654321");
      expect(sent).toBe(true);
      expect(mockResendEmailsSend).toHaveBeenCalledOnce();
      expect(mockResendEmailsSend.mock.calls[0][0]).toMatchObject({
        from: "noreply@verified-clinic.org",
        to: "doctor@example.com",
      });
      expect(mockSend).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("retries with onboarding@resend.dev when configured Resend domain is unverified", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.EMAIL_FROM = "noreply@recallcare.dev";
    mockResendEmailsSend
      .mockResolvedValueOnce({
        data: null,
        error: {
          statusCode: 403,
          name: "validation_error",
          message: "The recallcare.dev domain is not verified.",
        },
      })
      .mockResolvedValueOnce({ data: { id: "fallback-email-1" }, error: null });

    try {
      const sent = await sendVerificationEmail("owner@example.com", "654321");
      expect(sent).toBe(true);
      expect(mockResendEmailsSend).toHaveBeenCalledTimes(2);
      expect(mockResendEmailsSend.mock.calls[1][0].from).toContain("onboarding@resend.dev");
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("does not fall back to placeholder SMTP when Resend fails", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASS = "pass";
    mockResendEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { statusCode: 403, name: "validation_error", message: "Testing email restriction" },
    });

    try {
      const sent = await sendVerificationEmail("other@example.com", "654321");
      expect(sent).toBe(false);
      expect(mockSend).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("falls back to non-placeholder SMTP when Resend fails", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_USER = "user@gmail.com";
    process.env.SMTP_PASS = "app-pass";
    mockResendEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { statusCode: 403, name: "validation_error", message: "Testing email restriction" },
    });
    mockSend.mockResolvedValueOnce({ messageId: "smtp-fallback-1" });

    try {
      const sent = await sendVerificationEmail("other@example.com", "654321");
      expect(sent).toBe(true);
      expect(mockSend).toHaveBeenCalledOnce();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("sends via EmailJS first in production even when RESEND_API_KEY is also present", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.EMAILJS_SERVICE_ID = "service_abc123";
    process.env.EMAILJS_TEMPLATE_ID = "template_otp456";
    process.env.EMAILJS_PUBLIC_KEY = "pub_789";
    process.env.EMAILJS_PRIVATE_KEY = "priv_secret";
    process.env.RESEND_API_KEY = "re_ignored_when_emailjs_set";

    const mockFetch = vi.fn().mockResolvedValueOnce(new Response("OK", { status: 200 }));
    vi.stubGlobal("fetch", mockFetch);

    try {
      const sent = await sendVerificationEmail("gopaljikrj@gmail.com", "654321");
      expect(sent).toBe(true);
      expect(mockFetch).toHaveBeenCalledOnce();
      const [url, init] = mockFetch.mock.calls[0];
      expect(url).toBe("https://api.emailjs.com/api/v1.0/email/send");
      const parsedBody = JSON.parse(init.body);
      expect(parsedBody).toMatchObject({
        service_id: "service_abc123",
        template_id: "template_otp456",
        user_id: "pub_789",
        accessToken: "priv_secret",
        template_params: expect.objectContaining({
          to_email: "gopaljikrj@gmail.com",
          email: "gopaljikrj@gmail.com",
          passcode: "654321",
          otp: "654321",
          code: "654321",
          time: expect.stringMatching(/^\d{2}:\d{2} UTC$/),
        }),
      });
      expect(mockResendEmailsSend).not.toHaveBeenCalled();
      expect(mockSend).not.toHaveBeenCalled();
      const loggedOutput = mockInfo.mock.calls.map((call: any) => JSON.stringify(call)).join(" ");
      expect(loggedOutput).not.toContain("654321");
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("returns false when EmailJS API fails and no usable SMTP fallback exists", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.EMAILJS_SERVICE_ID = "service_abc123";
    process.env.EMAILJS_TEMPLATE_ID = "template_otp456";
    process.env.EMAILJS_PUBLIC_KEY = "pub_789";
    process.env.RESEND_API_KEY = "re_should_not_run";
    process.env.SMTP_HOST = "smtp.example.com";

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("API calls are disabled for non-browser applications", { status: 403 }));
    vi.stubGlobal("fetch", mockFetch);

    try {
      const sent = await sendVerificationEmail("gopaljikrj@gmail.com", "654321");
      expect(sent).toBe(false);
      expect(mockResendEmailsSend).not.toHaveBeenCalled();
      expect(mockSend).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });
});

describe("sendCriticalRiskAlert", () => {
  beforeEach(() => {
    mockInfo.mockClear();
    mockWarn.mockClear();
    mockError.mockClear();
    mockSend.mockReset();
    mockResendEmailsSend.mockReset();
    clearEmailEnv();
  });

  afterEach(() => {
    clearEmailEnv();
    vi.restoreAllMocks();
  });

  it("logs the critical risk alert in non-production environments", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      const sent = await sendCriticalRiskAlert("doc@example.com", "Jane Doe", 85.5, 123);
      expect(sent).toBe(true);
      const loggedOutput = mockInfo.mock.calls.map((call: any) => JSON.stringify(call)).join(" ");
      expect(loggedOutput).toContain("CRITICAL RISK ALERT MOCK LOG");
      expect(loggedOutput).toContain("doc@example.com");
      expect(loggedOutput).toContain("Jane Doe");
      expect(loggedOutput).toContain("85.5%");
      expect(loggedOutput).toContain("123");
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it("does not log mock critical risk details to console in production", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.SMTP_HOST = "smtp.test.com";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASS = "pass";
    try {
      mockSend.mockResolvedValueOnce({ messageId: "test-id" });
      const sent = await sendCriticalRiskAlert("doc@example.com", "Jane Doe", 85.5, 123);
      expect(sent).toBe(true);
      const loggedOutput = mockInfo.mock.calls.map((call: any) => JSON.stringify(call)).join(" ");
      expect(loggedOutput).not.toContain("CRITICAL RISK ALERT MOCK LOG");
    } finally {
      process.env.NODE_ENV = originalEnv;
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;
    }
  });
});

describe("validateEmailConfig", () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    clearEmailEnv();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    clearEmailEnv();
  });

  it("does not throw outside production", () => {
    process.env.NODE_ENV = "development";
    expect(() => validateEmailConfig()).not.toThrow();
  });

  it("throws EmailConfigurationError when production email config is missing", () => {
    process.env.NODE_ENV = "production";
    expect(() => validateEmailConfig()).toThrow(EmailConfigurationError);
  });

  it("does not throw in production when EmailJS credentials are set", () => {
    process.env.NODE_ENV = "production";
    process.env.EMAILJS_SERVICE_ID = "service_abc123";
    process.env.EMAILJS_TEMPLATE_ID = "template_otp456";
    process.env.EMAILJS_PUBLIC_KEY = "pub_789";
    process.env.EMAILJS_PRIVATE_KEY = "priv_secret";
    expect(() => validateEmailConfig()).not.toThrow();
  });

  it("does not throw in production when RESEND_API_KEY is set", () => {
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_123";
    expect(() => validateEmailConfig()).not.toThrow();
  });

  it("does not throw in production when SMTP variables are set", () => {
    process.env.NODE_ENV = "production";
    process.env.SMTP_HOST = "smtp.test.com";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASS = "pass";
    expect(() => validateEmailConfig()).not.toThrow();
  });
});
