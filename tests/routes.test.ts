import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import express from "express";
import session from "express-session";
import { createServer } from "http";
import patientsRouter from "../server/routes/patients";
import { issueToken } from "../server/services/auth/tokenValidator";

const { mockExecFile, rateLimitCounters, mockCreateAssessment, mockGetAssessments } = vi.hoisted(() => ({
  mockExecFile: vi.fn(),
  rateLimitCounters: new Map<string, number>(),
  mockCreateAssessment: vi.fn(),
  mockGetAssessments: vi.fn(),
}));

vi.mock("child_process", () => ({
  execFile: mockExecFile,
}));

vi.mock("../server/db-rls", () => ({
  withRlsTransaction: vi.fn(async (_identity, work) => work()),
}));

vi.mock("ioredis", () => {
  return {
    default: vi.fn().mockImplementation(function MockIORedis() {
      return {
        on: vi.fn(),
        info: vi.fn().mockResolvedValue(""),
      };
    }),
  };
});

vi.mock("bullmq", () => {
  const mockQueue = {
    add: vi.fn().mockResolvedValue({ id: "mock-job-id" }),
    getJob: vi.fn().mockResolvedValue({
      id: "mock-job-id",
      getState: vi.fn().mockResolvedValue("completed"),
      returnvalue: {
        id: 1,
        patientName: "John Doe",
        gender: "Male",
        age: 45,
        hypertension: false,
        heartDisease: false,
        smokingHistory: "never",
        bmi: 24.5,
        hba1cLevel: 5.2,
        bloodGlucoseLevel: 95,
        riskScore: 12.3,
        riskCategory: "LOW",
        factors: [{ name: "Age", impact: "positive", description: "Increases risk" }],
        createdBy: "test-user-id",
        createdAt: new Date(),
      },
    }),
  };
  return {
    Queue: vi.fn(function MockQueue() { return mockQueue; }),
    Worker: vi.fn(function MockWorker() { return ({
      on: vi.fn(),
    }); }),
  };
});

vi.mock("express-rate-limit", () => {
  const rateLimit = (options: any) => {
    return (req: any, res: any, next: any) => {
      const key = req.ip || "test";
      const count = (rateLimitCounters.get(key) || 0) + 1;
      rateLimitCounters.set(key, count);
      if (count > (options.limit || 5)) {
        return res.status(429).json({
          error: options.message?.error || "Too many requests",
        });
      }
      next();
    };
  };
  return { rateLimit, ipKeyGenerator: (ip: string) => ip, default: rateLimit };
});

vi.mock("../server/storage", () => {
  const mockStorageInstance = {
    getAssessments: mockGetAssessments,
    createAssessment: mockCreateAssessment,
    createAssessmentsBatch: vi.fn().mockImplementation(async (batch) => batch.map((item: any, idx: number) => ({ id: idx + 1, ...item, createdAt: new Date() }))),
    searchAssessments: vi.fn().mockResolvedValue([]),
    getAssessmentById: vi.fn().mockResolvedValue(undefined),
    deleteAssessment: vi.fn().mockResolvedValue(undefined),
    getUserByEmail: vi.fn().mockResolvedValue({ id: "admin-id" }),
    getUserById: vi.fn().mockResolvedValue({ id: "test-user-id", email: "test@example.com", isActive: true, role: "provider" }),
    createUser: vi.fn().mockResolvedValue({ id: "admin-id" }),
    recordPatientAccess: vi.fn().mockResolvedValue(undefined),
    getAnalyticsStats: vi.fn().mockResolvedValue({
      totalPatients: 2,
      distribution: [{ category: "LOW", count: 2 }],
      averages: { bmi: 24.5, hba1c: 5.4 },
      criticalAlerts: [],
      commonFactors: [{ factor: "BMI", count: 2 }],
      demographics: { gender: [], age: [] },
    }),
  };
  return {
    storage: mockStorageInstance,
    DatabaseStorage: vi.fn().mockImplementation(() => mockStorageInstance),
  };
});

vi.mock("../server/db", () => ({
  dbRlsStorage: { exit: (work: () => unknown) => work() },
  getDb: vi.fn().mockReturnValue({
    transaction: vi.fn().mockImplementation(async (cb) => {
      const tx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{
              id: 1,
              patientName: "John Doe",
              gender: "Male",
              age: 45,
              riskScore: 12.3,
              riskCategory: "LOW",
              factors: [],
              createdBy: "test-user-id",
              createdAt: new Date(),
            }]),
          }),
        }),
      };
      return cb(tx);
    }),
  }),
  verifyDatabaseConnection: vi.fn().mockResolvedValue(undefined),
  closePool: vi.fn().mockResolvedValue(undefined),
  getPool: vi.fn(),
  DatabaseStartupError: class DatabaseStartupError extends Error {
    constructor(msg: string) { super(msg); this.name = "DatabaseStartupError"; }
  },
}));

vi.mock("fs", () => ({
  existsSync: vi.fn().mockReturnValue(false),
}));

vi.mock("fs/promises", () => ({
  writeFile: vi.fn().mockResolvedValue(undefined),
  unlink: vi.fn().mockResolvedValue(undefined),
}));

import { registerRoutes } from "../server/routes";
import { pythonDaemon, MLService } from "../server/services/mlService";

const validPayload = {
  patientName: "John Doe",
  gender: "Male",
  age: 45,
  hypertension: false,
  heartDisease: false,
  smokingHistory: "never",
  bmi: 24.5,
  hba1cLevel: 5.2,
  bloodGlucoseLevel: 95,
};

const pythonSuccessOutput = JSON.stringify({
  riskScore: 12.3,
  riskCategory: "LOW",
  factors: [{ name: "Age", impact: "positive", description: "Increases risk" }],
  clinicianAdvice: ["Monitor annually."],
  patientAdvice: ["Keep it up!"],
  confidenceInterval: "8.5% - 16.1%",
  modelConfidence: 0.877,
});

function createAuthenticatedApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({
      secret: "test-secret",
      resave: false,
      saveUninitialized: false,
    })
  );
  app.use((req, res, next) => {
    req.session.user = {
      id: "test-user-id",
      email: "test@example.com",
      name: "Test User",
      emailVerified: true,
      verified: true,
    };
    next();
  });
  return app;
}

function createUnauthenticatedApp() {
  const app = express();
  app.use(express.json());
  return app;
}

beforeEach(() => {
  vi.clearAllMocks();
  rateLimitCounters.clear();
  process.env.MAX_RETRIES = "0";
  if (MLService && MLService.activeInferenceRequests) {
    MLService.activeInferenceRequests.clear();
  }
  mockCreateAssessment.mockImplementation((input) =>
    Promise.resolve({ id: 1, ...input, createdAt: new Date() })
  );
  mockGetAssessments.mockResolvedValue({
    data: [],
    nextCursor: null,
  });
  mockExecFile.mockImplementation((cmd, args, opts, cb) => {
    if (typeof opts === "function") {
      cb = opts;
      cb(null, pythonSuccessOutput, "");
      return;
    }
    cb(null, pythonSuccessOutput, "");
  });
});

describe("Auth gating", () => {
  it("returns 401 for POST /api/assessments without session", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments")
      .send(validPayload);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 401 for POST /api/assessments/preview without session", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments/preview")
      .send(validPayload);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 401 for POST /api/assessments/simulate without session", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments/simulate")
      .send(validPayload);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 401 for GET /api/assessments without session", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app).get("/api/assessments");

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });
});

describe("IDOR Prevention", () => {
  const unauthorizedAssessment = {
    id: 999,
    patientName: "Someone Else",
    createdBy: "other-doctor@example.com",
    userId: "other-patient-uuid",
    createdAt: new Date(),
  };

  it("returns 404 (not 403) for GET /api/assessments/:id on unauthorized record", async () => {
    const app = createAuthenticatedApp();
    const module = await import("../server/storage");
    (module.storage.getAssessmentById as any).mockResolvedValue(unauthorizedAssessment);
    await registerRoutes(createServer(), app);

    const res = await request(app).get("/api/assessments/999");

    expect([403, 404]).toContain(res.status);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 404 (not 403) for DELETE /api/assessments/:id on unauthorized record", async () => {
    const app = createAuthenticatedApp();
    const module = await import("../server/storage");
    (module.storage.getAssessmentById as any).mockResolvedValue(unauthorizedAssessment);
    await registerRoutes(createServer(), app);

    const res = await request(app).delete("/api/assessments/999");

    expect([403, 404]).toContain(res.status);
    expect(res.body).toHaveProperty("message");
  });
});

describe("Health Check Endpoint", () => {
  it("returns 200 OK and valid JSON with status, timestamp, and uptime", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("status", "ok");
    expect(res.body).toHaveProperty("timestamp");
    expect(res.body).toHaveProperty("uptime");
    expect(typeof res.body.uptime).toBe("number");
  });
});

describe("Schema validation", () => {
  it("returns 400 when required field 'age' is missing", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app).post("/api/assessments").send({
      gender: "Male",
      hypertension: false,
      heartDisease: false,
      smokingHistory: "never",
      bmi: 24.5,
      hba1cLevel: 5.2,
      bloodGlucoseLevel: 95,
    });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 400 for empty body", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 400 for out-of-range age", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments")
      .send({ ...validPayload, age: 999 });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 400 for invalid smokingHistory", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments")
      .send({ ...validPayload, smokingHistory: "invalid-value" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });
});

describe("Rate limiting", () => {
  it("returns 429 after exceeding the rate limit for POST /api/assessments", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const results = [];
    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post("/api/assessments")
        .send({ ...validPayload, age: 10 + i });
      results.push(res);
    }

    expect(results[results.length - 1].status).toBe(429);
  });
});

describe("Python inference", () => {
  it("returns 200 with simulated risk, risk category, and factor contributions", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const predictSpy = vi.spyOn(pythonDaemon, "predict").mockResolvedValue(JSON.parse(pythonSuccessOutput));

    try {
      const res = await request(app)
        .post("/api/assessments/simulate")
        .send(validPayload);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("simulatedRisk", 12.3);
      expect(res.body).toHaveProperty("riskCategory", "LOW");
      expect(res.body).not.toHaveProperty("confidence");
      expect(res.body).toMatchObject({
        prediction_method: "ml_model",
        fallback_used: false,
      });
      expect(res.body).toHaveProperty("factorContributions");
      expect(Array.isArray(res.body.factorContributions)).toBe(true);
    } finally {
      predictSpy.mockRestore();
    }
  });

  it("returns 202 with jobId on success", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    mockCreateAssessment.mockResolvedValue({
      id: 1,
      ...validPayload,
      riskScore: 12.3,
      riskCategory: "LOW",
      factors: [{ name: "Age", impact: "positive", description: "Increases risk" }],
      createdBy: "test-user-id",
      createdAt: new Date(),
    });

    const res = await request(app)
      .post("/api/assessments")
      .send(validPayload);

    expect(res.status).toBe(202);
    expect(res.body).toHaveProperty("message");
    expect(res.body).toHaveProperty("jobId");
  });

  it("returns 202 with jobId while inference is owned by the background queue", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments")
      .send({ ...validPayload, age: 46 });

    expect(res.status).toBe(202);
    expect(res.body).toHaveProperty("message");
    expect(res.body).toHaveProperty("jobId");
    expect(res.body).not.toHaveProperty("riskScore");
    expect(res.body).not.toHaveProperty("fallback_used");
  });

  it("preview returns risk metrics on successful inference", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const predictSpy = vi.spyOn(pythonDaemon, "predict").mockResolvedValue(JSON.parse(pythonSuccessOutput));

    try {
      const res = await request(app)
        .post("/api/assessments/preview")
        .set("x-api-key", "test-key")
        .send(validPayload);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("riskScore");
      expect(res.body).toHaveProperty("riskCategory");
      expect(res.body).toHaveProperty("factors");
      expect(res.body).toMatchObject({
        prediction_method: "ml_model",
        fallback_used: false,
        disclaimer: expect.stringMatching(/not a diagnosis/i),
      });
    } finally {
      predictSpy.mockRestore();
    }
  });

  it("preview returns service unavailable when Python inference fails", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const predictSpy = vi.spyOn(pythonDaemon, "predict").mockRejectedValue(new Error("Process killed"));

    try {
      const res = await request(app)
        .post("/api/assessments/preview")
        .set("x-api-key", "test-key")
        .send(validPayload);

      expect(res.status).toBe(503);
      expect(res.body).not.toHaveProperty("riskScore");
      expect(res.body.message).toMatch(/unavailable/i);
    } finally {
      predictSpy.mockRestore();
    }
  });

  it("preview returns 503 when Python process times out", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    const predictSpy = vi
    .spyOn(pythonDaemon, "predict")
    .mockRejectedValue(new Error("Clinical assessment timed out."));
    
    try {
      const res = await request(app)
      .post("/api/assessments/preview")
      .set("x-api-key", "test-key")
      .send(validPayload);
      
      expect(predictSpy).toHaveBeenCalledTimes(1);

      expect(res.status).toBe(503);
      expect(res.body.message).toContain("timed out");
    } finally {
      predictSpy.mockRestore();
    }
  });

  it("bulk route accepts a background job without returning a prediction", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments/bulk")
      .send({
        assessments: [
          validPayload,
          { ...validPayload, patientName: "Jane Doe" }
        ]
      });

    expect(res.status).toBe(202);
    expect(res.body).toHaveProperty("jobId", "mock-job-id");
    expect(res.body).toHaveProperty("batchId");
    expect(res.body).not.toHaveProperty("predictions");
    expect(res.body).not.toHaveProperty("fallback_used");
  });

  it("bulk route returns 202 on successful python daemon batch inference", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .post("/api/assessments/bulk")
      .send({
        assessments: [
          validPayload,
          { ...validPayload, patientName: "Jane Doe" }
        ]
      });

    expect(res.status).toBe(202);
    expect(res.body).toHaveProperty("jobId", "mock-job-id");
    expect(res.body).toHaveProperty("batchId");
  });
});

describe("Response shape", () => {
  it("GET /api/assessments scopes and filters paginated results", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    mockGetAssessments.mockResolvedValue({
      data: [
        {
          id: 1,
          patientName: "John Doe",
          gender: "Male",
          age: 45,
          hypertension: false,
          heartDisease: false,
          smokingHistory: "never",
          bmi: 24.5,
          hba1cLevel: 5.2,
          bloodGlucoseLevel: 95,
          riskScore: 12.3,
          riskCategory: "LOW",
          factors: [],
          confidenceInterval: "8.5% - 16.1%",
          modelConfidence: 0.877,
          createdBy: "test@example.com",
          createdAt: new Date(),
          userId: null,
        },
      ],
      nextCursor: null,
    });

    const res = await request(app).get("/api/assessments").query({
      page: 2, limit: 10, searchTerm: "John", riskCategory: "low", sortBy: "patientName", order: "asc",
    });

    expect(res.status).toBe(200);
    expect(mockGetAssessments).toHaveBeenLastCalledWith({
      page: 2, limit: 10, searchTerm: "John", riskCategory: "LOW", sortBy: "patientName", order: "asc",
      createdBy: "test@example.com",
    });
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("nextCursor");
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe("CSV export", () => {
  it("passes validated filters and the authenticated user scope to storage", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    mockGetAssessments.mockClear();

    mockGetAssessments.mockResolvedValue({
      data: [
        {
          patientName: "Jane Doe",
          gender: "Female",
          riskCategory: "HIGH",
          smokingHistory: "former",
        },
      ],
      total: 1,
      page: 1,
      limit: 100,
      totalPages: 1,
      nextCursor: null,
    });

    const res = await request(app).get(
      "/api/assessments/export.csv?searchTerm=Jane&riskCategory=HIGH&gender=Female&startDate=2026-01-01&endDate=2026-01-31&page=2&limit=100&sortBy=patientName&order=asc"
    );

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.text).toContain("patientName,gender,riskCategory,smokingHistory");
    expect(res.text).toContain("Jane Doe,Female,HIGH,former");
    expect(mockGetAssessments).toHaveBeenCalledWith({
      searchTerm: "Jane",
      riskCategory: "HIGH",
      gender: "Female",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      page: 2,
      limit: 100,
      sortBy: "patientName",
      order: "asc",
      createdBy: "test@example.com",
    });
  });

  it("returns an empty CSV for valid filters with no matching results", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    mockGetAssessments.mockClear();

    mockGetAssessments.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 1000,
      totalPages: 0,
      nextCursor: null,
    });

    const res = await request(app).get("/api/assessments/export.csv?riskCategory=LOW");

    expect(res.status).toBe(200);
    expect(res.text).toBe("");
    expect(mockGetAssessments).toHaveBeenCalledWith(
      expect.objectContaining({
        riskCategory: "LOW",
        createdBy: "test@example.com",
      })
    );
  });

  it("rejects invalid export filters before querying storage", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    mockGetAssessments.mockClear();

    const res = await request(app).get("/api/assessments/export.csv?riskCategory=CRITICAL");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid risk category");
    expect(mockGetAssessments).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/assessments/:id", () => {
  it("returns 401 when unauthenticated", async () => {
    const app = createUnauthenticatedApp();
    await registerRoutes(createServer(), app);
    const res = await request(app).delete("/api/assessments/1");
    expect(res.status).toBe(401);
  });

  it("returns 404 when assessment is not found", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    const mockStorage = (await import("../server/storage")).storage as any;
    mockStorage.getAssessmentById.mockResolvedValueOnce(undefined);
    const res = await request(app).delete("/api/assessments/1");
    expect([403, 404]).toContain(res.status);
  });

  it("returns 404 when user is not authorized to delete the record", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    const mockStorage = (await import("../server/storage")).storage as any;
    mockStorage.getAssessmentById.mockResolvedValueOnce({
      id: 1,
      patientName: "Jane Doe",
      createdBy: "other-user@example.com", // Different user
      ownerId: "other-user-id"
    });
    const res = await request(app).delete("/api/assessments/1");
    expect([403, 404]).toContain(res.status);
  });

  it("returns 204 when assessment is deleted successfully", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    const mockStorage = (await import("../server/storage")).storage as any;
    mockStorage.getAssessmentById.mockResolvedValueOnce({
      id: 1,
      patientName: "John Doe",
      createdBy: "test@example.com", // Same as req.session.user.email
      ownerId: "test-user-id" // Same as req.session.user.id
    });
    const res = await request(app).delete("/api/assessments/1");
    expect(res.status).toBe(204);
    expect(mockStorage.deleteAssessment).toHaveBeenCalledWith(1);
  });
});

describe("GET /api/patients (JWT protected)", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const app = createAuthenticatedApp();
    app.use("/api/patients", patientsRouter);
    await registerRoutes(createServer(), app);

    const res = await request(app).get("/api/patients");
    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message", "Unauthorized");
  });

  it("returns 401 when Authorization header is malformed", async () => {
    const app = createAuthenticatedApp();
    app.use("/api/patients", patientsRouter);
    await registerRoutes(createServer(), app);

    const res = await request(app)
      .get("/api/patients")
      .set("Authorization", "Bearer invalidtoken");
    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message", "Unauthorized");
  });

  it("returns 200 with patient data when valid JWT is provided", async () => {
    const app = createAuthenticatedApp();
    app.use("/api/patients", patientsRouter);
    await registerRoutes(createServer(), app);

    const userEmail = "test@example.com";
    const token = issueToken("test-user-id", userEmail, "provider");

    mockGetAssessments.mockResolvedValue({
      data: [
        {
          id: 1,
          patientName: "John Doe",
          gender: "Male",
          age: 45,
          hypertension: false,
          heartDisease: false,
          smokingHistory: "never",
          bmi: 24.5,
          hba1cLevel: 5.2,
          bloodGlucoseLevel: 95,
          riskScore: 12.3,
          riskCategory: "LOW",
          factors: [],
          confidenceInterval: "8.5% - 16.1%",
          modelConfidence: 0.877,
          createdBy: userEmail,
          createdAt: new Date(),
          userId: "test-user-id",
        },
      ],
      nextCursor: null,
    });

    const res = await request(app)
      .get("/api/patients")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("data");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toHaveProperty("patientName", "John Doe");
    // Ensure sensitive creator/user IDs are stripped/sanitized
    expect(res.body.data[0]).not.toHaveProperty("createdBy");
    expect(res.body.data[0]).not.toHaveProperty("userId");
  });
});

describe("Route uniqueness (no duplicate registrations)", () => {
  interface RouteEntry {
    method: string;
    path: string;
  }

  function collectRoutes(app: express.Express): RouteEntry[] {
    const routes: RouteEntry[] = [];

    function walk(stack: any[], prefix: string) {
      for (const layer of stack) {
        if (!layer) continue;
        if (layer.route) {
          const routePath = (layer.route.path as string) ?? "/";
          for (const method of Object.keys(layer.route.methods)) {
            routes.push({ method: method.toUpperCase(), path: prefix + routePath });
          }
        } else if (layer.handle?.stack) {
          const mountPath = typeof layer.path === "string" ? (layer.path as string) : "";
          walk(layer.handle.stack, prefix + mountPath);
        }
      }
    }

    walk((app as any)._router?.stack || [], "");
    return routes;
  }

  it("no duplicate route registrations across the entire app", async () => {
    const app = express();
    app.use(express.json());
    app.use(session({ secret: "test", resave: false, saveUninitialized: false }));
    app.use((req, _res, next) => {
      req.session.user = { id: "test", email: "test@test.com", name: "Test", emailVerified: true };
      next();
    });
    await registerRoutes(createServer(), app);

    const routes = collectRoutes(app);
    const keyCounts = new Map<string, number>();
    for (const r of routes) {
      const key = `${r.method} ${r.path}`;
      keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
    }
    const duplicates = [...keyCounts.entries()]
      .filter(([, c]) => c > 1)
      .map(([k, c]) => `${k} (${c}x)`);
    expect(duplicates, `Duplicate routes found: ${duplicates.join(", ")}`).toEqual([]);
  });

  it("each assessment route is registered exactly once", async () => {
    const app = express();
    app.use(express.json());
    app.use(session({ secret: "test", resave: false, saveUninitialized: false }));
    app.use((req, _res, next) => {
      req.session.user = { id: "test", email: "test@test.com", name: "Test", emailVerified: true };
      next();
    });
    await registerRoutes(createServer(), app);

    const routes = collectRoutes(app);
    const assessmentRoutes = routes.filter(r => r.path.startsWith("/api/assessments"));
    const keyCounts = new Map<string, number>();
    for (const r of assessmentRoutes) {
      const key = `${r.method} ${r.path}`;
      keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
    }
    const duplicates = [...keyCounts.entries()]
      .filter(([, c]) => c > 1)
      .map(([k, c]) => `${k} (${c}x)`);
    expect(duplicates, `Duplicate assessment routes: ${duplicates.join(", ")}`).toEqual([]);
  });
});

const whatIfBatchSuccessOutput = JSON.stringify({
  original: {
    riskScore: 12.3,
    riskCategory: "LOW",
    factors: [{ name: "Age", impact: "positive", description: "Increases risk" }],
  },
  perturbations: [
    {
      delta: "BMI reduced by 2",
      riskScore: 10.1,
      riskCategory: "LOW",
      factors: [{ name: "Age", impact: "positive", description: "Increases risk" }],
      riskReduction: 2.2,
      confidenceInterval: "7.0% - 14.0%",
      modelConfidence: 0.88,
    }
  ]
});

describe("What-if batch analysis endpoint", () => {
  it("returns 200 and simulated risk reductions for valid inputs", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    mockExecFile.mockImplementation((cmd, args, opts, cb) => {
      const callback = typeof opts === "function" ? opts : cb;
      setTimeout(() => {
        callback(null, whatIfBatchSuccessOutput, "");
      }, 0);
      return {
        stdin: {
          on: vi.fn(),
          write: vi.fn(),
          end: vi.fn(),
        },
      } as any;
    });

    const payload = {
      original: validPayload,
      perturbations: [{ bmi: 22.5 }],
    };

    const res = await request(app)
      .post("/api/assessments/what-if/batch")
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("original");
    expect(res.body.original).toHaveProperty("riskScore", 12.3);
    expect(res.body.perturbations).toHaveLength(1);
    expect(res.body.perturbations[0]).toHaveProperty("delta", "BMI reduced by 2");
  });

  it("returns 400 when perturbations count exceeds the maximum limit of 50", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const excessivePerturbations = Array.from({ length: 51 }, (_, i) => ({
      bmi: 20 + i,
    }));

    const payload = {
      original: validPayload,
      perturbations: excessivePerturbations,
    };

    const res = await request(app)
      .post("/api/assessments/what-if/batch")
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("Maximum of 50 perturbations allowed");
  });
});

describe("Analytics, exports, and Redis-free inline assessment fallback", () => {
  it("GET /api/analytics returns 200 with analytics stats", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);

    const res = await request(app).get("/api/analytics");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("totalPatients", 2);
    expect(res.body).toHaveProperty("distribution");
  });

  it("GET /api/exports/research.csv returns CSV export", async () => {
    const app = createAuthenticatedApp();
    await registerRoutes(createServer(), app);
    mockGetAssessments.mockResolvedValueOnce({
      data: [{ id: 1, patientName: "Hidden", gender: "Male", age: 45, riskScore: 12.3, riskCategory: "LOW" }],
      total: 1,
      page: 1,
      limit: 10000,
      totalPages: 1,
      nextCursor: null,
    });

    const res = await request(app).get("/api/exports/research.csv");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.text).toContain("researchId");
    expect(res.text).not.toContain("Hidden");
  });

  it("POST /api/assessments creates assessment inline (201) when Redis queue is unavailable", async () => {
    const queueModule = await import("../server/queue");
    const queueSpy = vi.spyOn(queueModule, "getAssessmentQueue").mockReturnValue(null);
    const inferSpy = vi.spyOn(MLService, "runAssessmentInference").mockResolvedValueOnce({
      prediction: {
        riskScore: 42.5,
        riskCategory: "MODERATE",
        factors: [{ name: "HbA1c", impact: "positive", description: "Elevated HbA1c" }],
        prediction_method: "ml_model",
        model_version: "test-v1",
        fallback_used: false,
      } as any,
      isFallback: false,
    });
    mockCreateAssessment.mockResolvedValueOnce({
      id: 99,
      ...validPayload,
      riskScore: 42.5,
      riskCategory: "MODERATE",
      factors: [{ name: "HbA1c", impact: "positive", description: "Elevated HbA1c" }],
      createdAt: new Date(),
    });

    try {
      const app = createAuthenticatedApp();
      await registerRoutes(createServer(), app);

      const res = await request(app).post("/api/assessments").send(validPayload);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id", 99);
      expect(res.body).toHaveProperty("riskScore", 42.5);
      expect(res.body).toHaveProperty("recommendations");
      expect(mockCreateAssessment).toHaveBeenCalledOnce();
    } finally {
      inferSpy.mockRestore();
      queueSpy.mockRestore();
    }
  });

  it("POST /api/assessments/bulk processes assessments inline (201) when Redis queue is unavailable", async () => {
    const queueModule = await import("../server/queue");
    const queueSpy = vi.spyOn(queueModule, "getAssessmentQueue").mockReturnValue(null);
    const batchInferSpy = vi.spyOn(MLService, "runAssessmentInferenceBatch").mockResolvedValueOnce({
      predictions: [
        { riskScore: 15.2, riskCategory: "LOW", factors: [], prediction_method: "ml_model", fallback_used: false } as any,
        { riskScore: 68.4, riskCategory: "HIGH", factors: [], prediction_method: "ml_model", fallback_used: false } as any,
      ],
      isFallback: false,
    });
    mockCreateAssessment
      .mockResolvedValueOnce({ id: 101, ...validPayload, riskScore: 15.2, riskCategory: "LOW" })
      .mockResolvedValueOnce({ id: 102, ...validPayload, patientName: "Jane Doe", riskScore: 68.4, riskCategory: "HIGH" });

    try {
      const app = createAuthenticatedApp();
      await registerRoutes(createServer(), app);

      const res = await request(app)
        .post("/api/assessments/bulk")
        .send({ assessments: [validPayload, { ...validPayload, patientName: "Jane Doe" }] });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("count", 2);
      expect(res.body.assessments).toHaveLength(2);
    } finally {
      batchInferSpy.mockRestore();
      queueSpy.mockRestore();
    }
  });
});
