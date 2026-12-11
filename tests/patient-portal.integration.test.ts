import { randomBytes, randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import express from "express";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { closePool } from "../server/db";
import { withRlsTransaction } from "../server/db-rls";
import { rlsContextMiddleware } from "../server/middleware/rlsContext";
import assessmentsRouter from "../server/routes/assessments.routes";
import patientPortalRouter from "../server/routes/patient.routes";
import { storage } from "../server/storage";

const { codes } = vi.hoisted(() => ({ codes: new Map<string, string>() }));
vi.mock("../server/email", async (importOriginal) => ({
  ...await importOriginal<typeof import("../server/email")>(),
  sendVerificationEmail: vi.fn(async (email: string, otp: string) => {
    codes.set(email, otp);
    return true;
  }),
}));

const databaseUrl = process.env.CIE_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("patient portal with a restricted PostgreSQL role", () => {
  const suffix = randomBytes(8).toString("hex");
  const database = `cie_test_${suffix}`;
  const role = `cie_app_${suffix}`;
  const owner = { id: randomUUID(), email: "clinician@example.test", role: "DOCTOR" };
  let admin: pg.Pool;
  let fixtures: pg.Pool;
  let originalUrl: string | undefined;
  let assessmentId: number;

  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/api/patient", patientPortalRouter);
  app.use("/api/assessments", (req, _res, next) => {
    req.session = { user: { ...owner, name: "Clinician", emailVerified: true } } as typeof req.session;
    next();
  }, rlsContextMiddleware, assessmentsRouter);

  beforeAll(async () => {
    originalUrl = process.env.DATABASE_URL;
    admin = new pg.Pool({ connectionString: databaseUrl });
    await admin.query(`CREATE ROLE ${role} NOLOGIN`);
    await admin.query(`CREATE DATABASE ${database}`);

    const fixtureUrl = new URL(databaseUrl!);
    fixtureUrl.pathname = `/${database}`;
    fixtures = new pg.Pool({ connectionString: fixtureUrl.toString() });
    await migrate(drizzle(fixtures), { migrationsFolder: "migrations" });
    await fixtures.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await fixtures.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`);
    await fixtures.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`);
    await fixtures.query(
      `INSERT INTO users (id, full_name, email, role, is_active, email_verified, medical_license_number, password_hash)
       VALUES ($1, 'Clinician', $2, $3, true, true, 'TEST-001', 'fixture')`,
      [owner.id, owner.email, owner.role],
    );

    const appUrl = new URL(fixtureUrl);
    appUrl.searchParams.set("options", `-c role=${role}`);
    process.env.DATABASE_URL = appUrl.toString();

    const result = await withRlsTransaction({ userId: owner.id, email: owner.email, role: owner.role }, () => storage.createAssessment({
      patientName: "Shared Name",
      age: 45,
      gender: "Female",
      hypertension: false,
      heartDisease: false,
      smokingHistory: "never",
      bmi: 25,
      hba1cLevel: 5.4,
      bloodGlucoseLevel: 104,
      riskScore: 10,
      riskCategory: "LOW",
      factors: [],
      ownerId: owner.id,
      userId: owner.id,
      createdBy: owner.email,
    }));
    assessmentId = result.id;
  }, 20000);

  afterAll(async () => {
    await closePool();
    if (originalUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalUrl;
    await fixtures?.end();
    if (admin) {
      await admin.query(`DROP DATABASE IF EXISTS ${database}`);
      await admin.query(`DROP ROLE IF EXISTS ${role}`);
      await admin.end();
    }
  });

  async function enroll(email: string) {
    const client = request.agent(app);
    await client.post("/api/patient/auth/register").send({
      patientName: "Shared Name", email, password: "test-password-123",
    }).expect(201);
    expect(codes.get(email)).toMatch(/^\d{6}$/);
    await client.post("/api/patient/auth/verify-otp").send({ email, otp: codes.get(email) }).expect(200);
    return client;
  }

  it("shares an assessment with one verified account and revokes the same link", async () => {
    const patient = await enroll("first@example.test");
    const sameName = await enroll("second@example.test");
    const before = await patient.get("/api/patient/assessments").expect(200);
    expect(before.body).toEqual({ data: [], total: 0 });

    const update = (email: string | null) => request(app).put(`/api/assessments/${assessmentId}/portal-access`)
      .set("Cookie", "csrf-token=integration-token")
      .set("X-CSRF-Token", "integration-token")
      .send({ email });

    await update("first@example.test").expect(200, { shared: true });
    const shared = await patient.get("/api/patient/assessments").expect(200);
    expect(shared.body.total).toBe(1);
    expect(shared.body.data[0].id).toBe(assessmentId);

    const unshared = await sameName.get("/api/patient/assessments").expect(200);
    expect(unshared.body).toEqual({ data: [], total: 0 });
    const trends = await patient.get("/api/patient/trends").expect(200);
    expect(trends.body).toHaveLength(1);
    await update("second@example.test").expect(409);
    await update(null).expect(200, { shared: false });
    const after = await patient.get("/api/patient/assessments").expect(200);
    expect(after.body).toEqual({ data: [], total: 0 });
  }, 15000);
});
