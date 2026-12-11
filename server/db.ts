import { AsyncLocalStorage } from "async_hooks";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";
import { logger } from "./logger";

export type DatabaseTransaction = Parameters<Parameters<NodePgDatabase<typeof schema>["transaction"]>[0]>[0];
export const dbRlsStorage = new AsyncLocalStorage<DatabaseTransaction>();

const { Pool } = pg;

let poolInstance: pg.Pool | undefined;
let dbInstance: NodePgDatabase<typeof schema> | undefined;

export class DatabaseStartupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseStartupError";
  }
}

function formatDatabaseStartupMessage(detail: string) {
  return [
    `Database startup check failed: ${detail}`,
    "Set DATABASE_URL to a reachable PostgreSQL database, then run npm run db:migrate before starting the server.",
    "Example: DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clinical_insight_engine",
  ].join("\n");
}

function getDatabaseUrl() {
  if (!process.env.DATABASE_URL) {
    throw new DatabaseStartupError(
      formatDatabaseStartupMessage("DATABASE_URL is not set."),
    );
  }

  return process.env.DATABASE_URL;
}

export function isTransientError(error: unknown): boolean {
  if (!error) return false;
  const message = (error as Error).message || String(error);
  const code = (error as any).code;

  const transientCodes = new Set([
    "08000", "08003", "08006", "08001", "08004",
    "57P01", "57P02", "57P03", "40001", "40003"
  ]);

  if (typeof code === "string" && transientCodes.has(code)) {
    return true;
  }

  const lowerMessage = message.toLowerCase();
  if (
    lowerMessage.includes("connection terminated") ||
    lowerMessage.includes("connreset") ||
    lowerMessage.includes("econnreset") ||
    lowerMessage.includes("econnrefused") ||
    lowerMessage.includes("etimedout") ||
    lowerMessage.includes("epipe") ||
    lowerMessage.includes("timeout expired") ||
    lowerMessage.includes("failed to acquire a connection") ||
    lowerMessage.includes("database is unreachable") ||
    lowerMessage.includes("connection timeout") ||
    lowerMessage.includes("terminating connection")
  ) {
    return true;
  }

  return false;
}

export async function withRetry<T>(
  operationName: string,
  fn: () => Promise<T>,
  maxAttempts = 5,
  initialDelayMs = 500,
  backoffFactor = 2
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      attempt++;
      if (attempt >= maxAttempts || !isTransientError(error)) {
        throw error;
      }
      const delay = initialDelayMs * Math.pow(backoffFactor, attempt - 1);
      logger.warn(
        { err: error, attempt, nextRetryDelayMs: delay, operation: operationName },
        `Database operation failed with transient error. Retrying...`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export function getPool() {
  if (!poolInstance) {
    const dbUrl = getDatabaseUrl();
    const useSSL =
      process.env.DB_SSL === "true" ||
      /supabase\.co|pooler\.supabase\.com/i.test(dbUrl);

    poolInstance = new Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 15000,
      idleTimeoutMillis: 30000,
      max: 10,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      ...(useSSL ? { ssl: { rejectUnauthorized: false } } : {}),
    });

    poolInstance.on("error", (err) => {
      logger.error({ err }, "Unexpected error on idle database client");
    });
  }

  return poolInstance;
}

export function getDb() {
  const rlsDb = dbRlsStorage.getStore();
  if (rlsDb) return rlsDb as any;

  if (!dbInstance) {
    const rawDb = drizzle(getPool(), { schema });
    const originalTransaction = rawDb.transaction.bind(rawDb);
    rawDb.transaction = function (
      this: typeof rawDb,
      transactionFn: (tx: any) => Promise<any>,
      config?: any
    ) {
      return withRetry(
        "db.transaction",
        () => originalTransaction(transactionFn, config),
        5,
        500
      );
    } as any;
    dbInstance = rawDb;
  }

  // Widen Drizzle typing at the boundary. This project has observed
  // substantial schema/type drift under drizzle/drizzle-zod versions,
  // causing call-site type failures that do not reflect runtime SQL.
  return dbInstance as any;
}


export async function verifyDatabaseConnection() {
  try {
    await getPool().query("select 1");
  } catch (error) {
    const detail = error instanceof Error ? (error as Error).message : String(error);
    throw new DatabaseStartupError(
      formatDatabaseStartupMessage(`PostgreSQL is unreachable. ${detail}`),
    );
  }

  if (process.env.NODE_ENV === "production") {
    const { rows: [security] } = await getPool().query<{
      rls_active: boolean | null;
      rls_forced: boolean | null;
      portal_policy_installed: boolean;
      role_bypasses_rls: boolean;
    }>(`
      select row_security_active(assessment.oid) as rls_active,
        assessment.relforcerowsecurity as rls_forced,
        exists (
          select 1 from pg_policy
          where polrelid = assessment.oid and polname = 'assessments_write_policy'
        ) as portal_policy_installed,
        db_role.rolsuper or db_role.rolbypassrls as role_bypasses_rls
      from pg_roles as db_role
      left join pg_class as assessment on assessment.oid = to_regclass('public.assessments')
      where db_role.rolname = current_user
    `);
    const problems: string[] = [];
    if (!security?.rls_forced || !security.portal_policy_installed) {
      problems.push("Apply 0007_patient_portal_access.sql with the database migration role.");
    }
    if (security?.role_bypasses_rls) {
      problems.push("Set DATABASE_URL to a separate application role without SUPERUSER or BYPASSRLS.");
    }
    if (!security?.rls_active && !problems.length) {
      problems.push("Confirm that PostgreSQL enforces row-level security for the role in DATABASE_URL.");
    }
    if (problems.length) {
      throw new DatabaseStartupError(
        `Assessment row-level security check failed. ${problems.join(" ")}`,
      );
    }
  }
}

export async function closePool(): Promise<void> {
  if (poolInstance) {
    try {
      await poolInstance.end();
    } catch (error) {
      logger.error({ err: error }, "Error closing database pool");
    }
    poolInstance = undefined;
    dbInstance = undefined;
  }
}
