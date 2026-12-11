import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closePool, getPool } from "../server/db";

try {
  await migrate(drizzle(getPool()), { migrationsFolder: "migrations" });
  console.log("Database migrations applied.");
} finally {
  await closePool();
}
