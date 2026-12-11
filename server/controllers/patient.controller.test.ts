import { describe, expect, it, vi, beforeEach } from "vitest";

// ── Hoisted mocks (must be created before vi.mock calls) ───────────────────

const { mockStorage, mockIssueToken, mockSendVerificationEmail, mockBcryptCompare } = vi.hoisted(() => {
  return {
    mockStorage: {
      getPatientUserByEmail: vi.fn(),
      registerPatientWithOtp: vi.fn(),
      getPatientUserById: vi.fn(),
      updatePatientEmailVerified: vi.fn(),
      getPortalAssessments: vi.fn(),
      getPortalTrends: vi.fn(),
      replacePatientOtp: vi.fn(),
      verifyPatientOtpAndSetVerified: vi.fn(),
    },
    mockIssueToken: vi.fn(() => "mock-jwt-token"),
    mockSendVerificationEmail: vi.fn(async () => true),
    mockBcryptCompare: vi.fn(() => true),
  };
});

vi.mock("../storage", () => ({
  storage: mockStorage,
}));

vi.mock("../email", () => ({
  sendVerificationEmail: mockSendVerificationEmail,
}));

vi.mock("../logger", () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("bcrypt", () => ({
  default: {
    hashSync: vi.fn(() => "$2b$10$mockedhashstring1234567890123456789012345678901"),
    compareSync: mockBcryptCompare,
  },
}));

vi.mock("../services/auth/tokenValidator", () => ({
  issueToken: mockIssueToken,
}));

// ── Subject under test ─────────────────────────────────────────────────────

import {
  registerPatient,
  loginPatient,
  verifyPatientOTP,
  getMe,
  getAssessments,
  getTrends,
} from "./patient.controller";

// ── Helpers ────────────────────────────────────────────────────────────────

function mockRequest(overrides: Record<string, any> = {}) {
  return {
    body: {},
    jwtUser: { sub: "user-1", email: "test@example.com", role: "PATIENT" },
    ...overrides,
  } as any;
}

function mockResponse() {
  const res: any = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.cookie = vi.fn(() => res);
  return res;
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("registerPatient", () => {
  const validBody = {
    patientName: "TestPatient",
    email: "patient@example.com",
    password: "securePass123",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a patient with emailVerified: false and stores OTP in DB", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue(undefined);
    const createdUser = {
      id: "patient-1",
      patientName: "TestPatient",
      email: "patient@example.com",
      emailVerified: false,
    };
    mockStorage.registerPatientWithOtp.mockResolvedValue(createdUser);

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await registerPatient(req, res);

    expect(mockStorage.registerPatientWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({ emailVerified: false }),
      expect.stringMatching(/^\d{6}$/),
      expect.any(Date),
    );
    const [, otpArg, expiresAtArg] = mockStorage.registerPatientWithOtp.mock.calls[0];
    expect(expiresAtArg.getTime()).toBeGreaterThan(Date.now());

    // Verify verification email was sent
    expect(mockSendVerificationEmail).toHaveBeenCalledWith("patient@example.com", otpArg);

    // Verify response
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      requiresOTP: true,
      pendingEmail: "patient@example.com",
      message: "OTP sent to email. Verify to complete registration.",
    });

    // Verify NO JWT was issued yet
    expect(mockIssueToken).not.toHaveBeenCalled();
  });

  it("returns 409 if email already exists", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({ id: "existing", email: "patient@example.com" });

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await registerPatient(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ message: "An account with this email already exists." });
    expect(mockStorage.registerPatientWithOtp).not.toHaveBeenCalled();
  });

  it("returns 409 when a concurrent signup already created that email", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue(undefined);
    mockStorage.registerPatientWithOtp.mockResolvedValue(undefined);
    const res = mockResponse();

    await registerPatient(mockRequest({ body: validBody }), res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(mockSendVerificationEmail).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid input", async () => {
    const req = mockRequest({ body: { patientName: "", email: "not-an-email", password: "12" } });
    const res = mockResponse();

    await registerPatient(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("handles email send failure gracefully — still returns 201", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue(undefined);
    mockStorage.registerPatientWithOtp.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email: "patient@example.com",
    });
    mockSendVerificationEmail.mockResolvedValueOnce(false);

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await registerPatient(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, requiresOTP: true }),
    );
  });
});

describe("loginPatient", () => {
  const validBody = { email: "patient@example.com", password: "securePass123" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs in verified patient successfully", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email: "patient@example.com",
      passwordHash: "$2b$10$hashed",
      isActive: true,
      emailVerified: true,
    });

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await loginPatient(req, res);

    expect(mockIssueToken).toHaveBeenCalledWith("patient-1", "patient@example.com", "PATIENT", "24h");
    expect(res.cookie).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      user: { id: "patient-1", patientName: "TestPatient", email: "patient@example.com" },
    });
  });

  it("blocks login for unverified patient and sends OTP", async () => {
    const user = {
      id: "patient-1",
      patientName: "TestPatient",
      email: "patient@example.com",
      passwordHash: "$2b$10$hashed",
      isActive: true,
      emailVerified: false,
    };
    mockStorage.getPatientUserByEmail.mockResolvedValue(user);

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await loginPatient(req, res);

    expect(mockIssueToken).not.toHaveBeenCalled();

    // Verify OTP was stored via replacePatientOtp (invalidates old tokens)
    expect(mockStorage.replacePatientOtp).toHaveBeenCalledWith(
      "patient-1",
      expect.stringMatching(/^\d{6}$/),
      expect.any(Date),
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "Email not verified. A verification code has been sent to your email.",
      requiresOTP: true,
      pendingEmail: "patient@example.com",
    });
  });

  it("returns 401 for invalid credentials", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue(undefined);

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await loginPatient(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 403 for deactivated account", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      passwordHash: "$2b$10$hash",
      isActive: false,
      emailVerified: true,
    });

    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await loginPatient(req, res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: "Account is deactivated." });
  });
});

describe("verifyPatientOTP", () => {
  const email = "patient@example.com";
  const otp = "123456";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verifies OTP and issues JWT", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email,
      emailVerified: false,
    });
    mockStorage.verifyPatientOtpAndSetVerified.mockResolvedValue({ success: true });

    const req = mockRequest({ body: { email, otp } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(mockStorage.verifyPatientOtpAndSetVerified).toHaveBeenCalledWith(
      expect.objectContaining({ id: "patient-1", email }),
      otp,
    );
    expect(mockIssueToken).toHaveBeenCalledWith("patient-1", email, "PATIENT", "24h");
    expect(res.cookie).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      user: { id: "patient-1", patientName: "TestPatient", email },
    });
  });

  it("rejects invalid OTP", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email,
      emailVerified: false,
    });
    mockStorage.verifyPatientOtpAndSetVerified.mockResolvedValue({
      success: false,
      status: 401,
      message: "Invalid OTP. 2 attempt(s) remaining.",
    });

    const req = mockRequest({ body: { email, otp: "999999" } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockIssueToken).not.toHaveBeenCalled();
  });

  it("locks out after too many failed attempts", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email,
      emailVerified: false,
    });
    mockStorage.verifyPatientOtpAndSetVerified.mockResolvedValue({
      success: false,
      status: 429,
      message: "Too many failed attempts. Please register or sign in again.",
    });

    const req = mockRequest({ body: { email, otp: "000000" } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(mockIssueToken).not.toHaveBeenCalled();
  });

  it("rejects OTP when no pending verification exists", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email,
      emailVerified: false,
    });
    mockStorage.verifyPatientOtpAndSetVerified.mockResolvedValue({
      success: false,
      status: 400,
      message: "No pending verification found for this email. Please register or sign in again.",
    });

    const req = mockRequest({ body: { email, otp } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockIssueToken).not.toHaveBeenCalled();
  });

  it("returns 404 if user not found", async () => {
    mockStorage.getPatientUserByEmail.mockResolvedValue(undefined);

    const req = mockRequest({ body: { email, otp } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(mockStorage.verifyPatientOtpAndSetVerified).not.toHaveBeenCalled();
    expect(mockIssueToken).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid input", async () => {
    const req = mockRequest({ body: { email: "not-email", otp: "12" } });
    const res = mockResponse();

    await verifyPatientOTP(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe("getMe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns patient user by JWT sub", async () => {
    mockStorage.getPatientUserById.mockResolvedValue({
      id: "patient-1",
      patientName: "TestPatient",
      email: "patient@example.com",
    });

    const req = mockRequest();
    const res = mockResponse();

    await getMe(req, res);

    expect(mockStorage.getPatientUserById).toHaveBeenCalledWith("user-1");
    expect(res.json).toHaveBeenCalledWith({
      user: { id: "patient-1", patientName: "TestPatient", email: "patient@example.com" },
    });
  });

  it("returns 404 if user not found", async () => {
    mockStorage.getPatientUserById.mockResolvedValue(undefined);

    const req = mockRequest();
    const res = mockResponse();

    await getMe(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe("portal record access", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks up records and trends by the verified account ID", async () => {
    const user = { id: "user-1", patientName: "Shared Name", isActive: true, emailVerified: true };
    mockStorage.getPatientUserById.mockResolvedValue(user);
    mockStorage.getPortalAssessments.mockResolvedValue({ data: [], total: 0 });
    mockStorage.getPortalTrends.mockResolvedValue([]);
    const req = mockRequest({ query: { limit: "-2", offset: "0" } });

    await getAssessments(req, mockResponse());
    await getTrends(req, mockResponse());

    expect(mockStorage.getPortalAssessments).toHaveBeenCalledWith(user.id, 1, 0);
    expect(mockStorage.getPortalTrends).toHaveBeenCalledWith(user.id);
  });

  it("withholds records for an inactive or unverified portal account", async () => {
    mockStorage.getPatientUserById.mockResolvedValue({ id: "user-1", isActive: true, emailVerified: false });
    const res = mockResponse();

    await getAssessments(mockRequest({ query: {} }), res);
    await getTrends(mockRequest(), res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(mockStorage.getPortalAssessments).not.toHaveBeenCalled();
    expect(mockStorage.getPortalTrends).not.toHaveBeenCalled();
  });
});
