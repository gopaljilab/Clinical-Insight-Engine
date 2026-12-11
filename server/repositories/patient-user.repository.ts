import { getDb } from "../db";
import { patientUsers, type PatientUser } from "@shared/schema";
import { eq } from "drizzle-orm";

export class PatientUserRepository {
  async findByEmail(email: string): Promise<PatientUser | undefined> {
    const db = getDb();
    const [result] = await db
      .select()
      .from(patientUsers)
      .where(eq(patientUsers.email, email))
      .limit(1);
    return result;
  }

  async findById(id: string): Promise<PatientUser | undefined> {
    const db = getDb();
    const [result] = await db
      .select()
      .from(patientUsers)
      .where(eq(patientUsers.id, id))
      .limit(1);
    return result;
  }

  async updateEmailVerified(id: string, verified: boolean): Promise<PatientUser> {
    const db = getDb();
    const [result] = await db
      .update(patientUsers)
      .set({ emailVerified: verified, updatedAt: new Date() })
      .where(eq(patientUsers.id, id))
      .returning();
    return result;
  }
}
