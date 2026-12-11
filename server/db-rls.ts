import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";
import { dbRlsStorage, getPool, type DatabaseTransaction } from "./db";

export interface RlsUserContext {
  userId: string;
  email: string;
  role: string;
}

let activeTransactions = 0;

export function getPoolMetrics() {
  const pool = getPool();
  return {
    activeRlsClients: activeTransactions,
    totalConnections: pool.totalCount,
    idleConnections: pool.idleCount,
    waitingClients: pool.waitingCount,
  };
}

export async function withRlsTransaction<T>(
  identity: RlsUserContext,
  work: (tx: DatabaseTransaction) => Promise<T>,
): Promise<T> {
  const db = drizzle(getPool(), { schema });
  return db.transaction(async (tx: DatabaseTransaction) => {
    activeTransactions++;
    try {
      await tx.execute(sql`
        SELECT set_config('app.current_user_id', ${identity.userId}, true),
          set_config('app.current_user_email', ${identity.email}, true),
          set_config('app.current_user_role', ${identity.role.toUpperCase()}, true)
      `);
      return await dbRlsStorage.run(tx, work, tx);
    } finally {
      activeTransactions--;
    }
  });
}
