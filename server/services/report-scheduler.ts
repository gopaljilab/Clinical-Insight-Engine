import cron from "node-cron";
import { getDb } from "../db";
import { withRlsTransaction } from "../db-rls";
import { users, assessments } from "@shared/schema";
import { and, eq, gte, or } from "drizzle-orm";
import { emailService } from "./email.service";

class ReportScheduler {
  constructor() {
    // We do not schedule immediately on import. Call init() from the app.
  }

  public init() {
    // Schedule Daily Report - runs at 8:00 AM every day
    cron.schedule("0 8 * * *", () => {
      this.generateAndSendReports("daily");
    });

    // Schedule Weekly Report - runs at 8:00 AM every Monday
    cron.schedule("0 8 * * 1", () => {
      this.generateAndSendReports("weekly");
    });

    console.log("Report Scheduler initialized (cron jobs registered).");
  }

  private async generateAndSendReports(frequency: "daily" | "weekly") {
    console.log(`Starting ${frequency} summary report generation...`);
    try {
      const db = getDb();
      // 1. Fetch users subscribed to this frequency
      const subscribedUsers = await db
        .select()
        .from(users)
        .where(and(eq(users.reportFrequency, frequency), eq(users.isActive, true), eq(users.emailVerified, true)));

      if (subscribedUsers.length === 0) {
        console.log(`No users subscribed for ${frequency} reports.`);
        return;
      }

      // 2. Fetch metrics for the required time window
      const now = new Date();
      const pastDate = new Date();
      if (frequency === "daily") {
        pastDate.setDate(now.getDate() - 1);
      } else {
        pastDate.setDate(now.getDate() - 7);
      }

      const timeframeStr = frequency === "daily" ? "Past 24 Hours" : "Past 7 Days";
      const emailSubject = `Clinical Insight Engine - ${frequency} Summary Report`;

      for (const user of subscribedUsers) {
        const identity = { userId: user.id, email: user.email, role: user.role ?? "PROVIDER" };
        const recent = await withRlsTransaction(identity, (tx) =>
          tx.select({ riskCategory: assessments.riskCategory }).from(assessments)
            .where(and(gte(assessments.createdAt, pastDate), or(
              eq(assessments.ownerId, user.id),
              eq(assessments.userId, user.id),
              eq(assessments.createdBy, user.email),
            ))),
        );
        const highRisk = recent.filter((assessment) => assessment.riskCategory === "HIGH").length;

        await emailService.sendEmail({
          to: user.email,
          subject: emailSubject,
          html: `<h2>Assessment summary · ${timeframeStr}</h2>
            <p>Total assessments: ${recent.length}</p>
            <p>High-risk assessments: ${highRisk}</p>
            <p>Manage report frequency in your dashboard settings.</p>`,
        });
      }

      console.log(`Successfully sent ${frequency} reports to ${subscribedUsers.length} users.`);
    } catch (error) {
      console.error(`Error generating ${frequency} reports:`, error);
    }
  }
}

export const reportScheduler = new ReportScheduler();
