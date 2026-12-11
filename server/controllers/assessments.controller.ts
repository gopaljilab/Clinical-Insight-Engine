import { type Request, type Response } from "express";
import { logger } from "../logger";
import { getAssessmentQueue } from "../queue";
import { z } from "zod";
import { api } from "@shared/routes";
import { storage } from "../storage";
import sanitizeHtml from "sanitize-html";
import { MLService, isPythonAvailable, type PredictionResult } from "../services/mlService";
import { calculateClinicalFallback } from "../services/clinicalFallback";
import { generateRecommendations } from "../services/recommendation-engine";
import { sendCriticalRiskAlert } from "../email";
import { ASSESSMENT_DISCLAIMER, buildAssessmentRecord } from "../services/assessmentRecord";
import { sanitizeDatabaseError, analyzeSearchInput, logSecurityEvent } from "../security/sqlProtection";
import { searchQuerySchema, assessmentsQuerySchema, cohortQuerySchema } from "../validation/searchValidation";
import { canAccessPatientRecord } from "../services/authz/patient-access";
import { logAccessAttempt } from "../security/access-audit";
import { validateDTO } from "../middleware/validateDTO";
import { getSafeServerErrorMessage } from "../security/errorSanitizer";
import { existsSync } from "fs";
import { execFile } from "child_process";
import path from "path";
import os from "os";
import { resolveAnalyzePyPath } from "../utils/paths";

const analyzePyPath = resolveAnalyzePyPath(import.meta.url);

const portalAccessInput = z.object({
  email: z.string().trim().email().max(255).nullable(),
});

export const updatePortalAccess = async (req: Request, res: Response) => {
  const id = z.coerce.number().int().positive().max(2147483647).safeParse(req.params.id);
  const input = portalAccessInput.safeParse(req.body);
  if (!id.success || !input.success) {
    return res.status(400).json({ message: "Provide a valid assessment and patient portal email." });
  }

  const actor = req.session?.user && await storage.getUserById(req.session.user.id);
  if (!actor?.isActive || !actor.emailVerified || actor.role?.toUpperCase() === "PATIENT") {
    return res.status(403).json({ message: "An active, verified clinician account is required." });
  }
  const assessment = await storage.getAssessmentById(id.data);
  if (!assessment || !canAccessPatientRecord(actor, assessment)) {
    return res.status(404).json({ message: "Assessment not found." });
  }

  let patientUserId: string | null = null;
  if (input.data.email !== null) {
    const patient = await storage.getPatientUserByEmail(input.data.email);
    if (!patient?.isActive || !patient.emailVerified) {
      return res.status(422).json({ message: "Ask the patient to verify this email in the patient portal first." });
    }
    patientUserId = patient.id;
  }

  if (!await storage.setPortalAssessmentAccess(id.data, patientUserId)) {
    return res.status(409).json({ message: "This assessment changed. Refresh and revoke any existing access before sharing again." });
  }

  await storage.recordPatientAccess({
    userId: actor.id,
    resourceType: "Assessment",
    resourceId: String(id.data),
    action: patientUserId ? "SHARE_PATIENT_PORTAL" : "REVOKE_PATIENT_PORTAL",
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
    granted: true,
  });
  return res.json({ shared: patientUserId !== null });
};

function getPythonExecutable() {
  const candidates =
    process.platform === "win32"
      ? [ path.resolve(".venv", "Scripts", "python.exe"), path.resolve("venv", "Scripts", "python.exe") ]
      : [ path.resolve(".venv", "bin", "python"), path.resolve("venv", "bin", "python") ];
  return candidates.find((candidate) => existsSync(candidate)) ?? (process.platform === "win32" ? "python" : "python3");
}

export const previewAssessment = async (req: Request, res: Response) => {
  try {
    const input = req.body;
    const { prediction, isFallback } = await MLService.runAssessmentInference(input, undefined, { throwOnFailure: true });

    return res.json({
      riskScore: prediction.riskScore,
      riskCategory: prediction.riskCategory,
      factors: prediction.factors ?? [],
      isFallback,
      prediction_method: prediction.prediction_method ?? (isFallback ? "rule_based" : "ml_model"),
      model_version: prediction.model_version ?? null,
      fallback_used: isFallback,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res
        .status(400)
        .json({ message: err.issues[0]?.message ?? "Invalid input" });
    }
    if ((err as Error).message === "Clinical assessment timed out." || (err as Error).message.includes("timed out")) {
      return res.status(503).json({ message: "Clinical assessment preview timed out." });
    }
    logger.error({ err, endpoint: "previewAssessment" }, "Error in preview assessment");
    return res.status(500).json({ message: getSafeServerErrorMessage(err) });
  }
};

export const simulateWhatIf = async (req: Request, res: Response) => {
  try {
    const input = req.body;
    const { prediction, isFallback } = await MLService.runAssessmentInference(input);
    return res.json({
      simulatedRisk: prediction.riskScore,
      riskCategory: prediction.riskCategory as "LOW" | "MODERATE" | "HIGH",
      factors: prediction.factors ?? [],
      confidenceInterval: prediction.confidenceInterval ?? null,
      modelConfidence: prediction.modelConfidence ?? null,
      isFallback,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid input" });
    }
    if ((err as Error).message === "Clinical assessment timed out." || (err as Error).message.includes("timed out")) {
      return res.status(503).json({ message: "What-if assessment timed out." });
    }
    if ((err as Error & { statusCode?: number }).statusCode === 503) {
      return res.status(503).json({ message: "ML inference service is unavailable. Please retry shortly." });
    }
    logger.error({ err, endpoint: "simulateWhatIf" }, "Error in what-if simulation");
    return res.status(500).json({ message: getSafeServerErrorMessage(err) });
  }
};

export const batchWhatIf = async (req: Request, res: Response) => {
  try {
    const parsed = api.assessments.whatIfBatch.input.parse(req.body);
    const { original, perturbations } = parsed;

    if (process.env.PREDICTION_MODE === "rule-based") {
      const originalResult = calculateClinicalFallback(original) as PredictionResult;
      const perturbationResults = perturbations.map((p: any) => {
        const variant = { ...original, ...p };
        const variantResult = calculateClinicalFallback(variant) as PredictionResult;
        const riskReduction = originalResult.riskScore - variantResult.riskScore;
        const desc = Object.keys(p).map(k => `${k}:${(original as any)[k] ?? '?'}->${(p)[k]}`).join("; ");
        return {
          delta: desc,
          riskScore: variantResult.riskScore,
          riskCategory: variantResult.riskCategory,
          factors: variantResult.factors ?? [],
          riskReduction: Number(riskReduction.toFixed(1)),
        };
      }).sort((a: any, b: any) => b.riskReduction - a.riskReduction);
      
      return res.json({
        original: originalResult,
        perturbations: perturbationResults,
        ranked: perturbationResults,
        isFallback: true,
        prediction_method: "rule_based",
        model_version: null,
        fallback_used: true,
      });
    }
    if (!isPythonAvailable) {
      return res.status(503).json({ message: "ML inference service is unavailable. Please retry shortly." });
    }

    const payload = { original, perturbations };

    const stdout = await new Promise<string>((resolve, reject) => {
      const child = execFile(
        getPythonExecutable(),
        [analyzePyPath, "counterfactual"],
        { timeout: 30000, maxBuffer: 10 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) reject(error);
          else resolve(stdout);
        }
      );

      if (child.stdin) {
        child.stdin.on("error", (err) => {
          logger.error({ err }, "Error writing to python stdin");
        });
        child.stdin.write(JSON.stringify(payload));
        child.stdin.end();
      }
    });

    const result = JSON.parse(stdout.trim());
    if (result?.error) {
      return res.status(400).json({ message: result.error });
    }

    return res.json({
      ...result,
      prediction_method: "ml_model",
      model_version: result?.original?.model_version ?? null,
      fallback_used: false,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid input" });
    }
    logger.error({ err }, "What-if batch analysis failed");
    return res.status(503).json({ message: "ML inference service is unavailable. Please retry shortly." });
  }
};

export const autoWhatIf = async (req: Request, res: Response) => {
  try {
    const input = api.assessments.create.input.parse(req.body);

    if (process.env.PREDICTION_MODE === "rule-based") {
      return res.status(503).json({ message: "Automatic counterfactual analysis requires ML mode." });
    }

    if (!isPythonAvailable) {
      return res.status(503).json({ message: "Python service is required for counterfactual auto analysis." });
    }

    const stdout = await new Promise<string>((resolve, reject) => {
      const child = execFile(
        getPythonExecutable(),
        [analyzePyPath, "counterfactual_auto"],
        { timeout: 30000, maxBuffer: 10 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) reject(error);
          else resolve(stdout);
        }
      );

      if (child.stdin) {
        child.stdin.on("error", (err) => {
          logger.error({ err }, "Error writing to python stdin");
        });
        child.stdin.write(JSON.stringify(input));
        child.stdin.end();
      }
    });

    const result = JSON.parse(stdout.trim());
    if (result?.error) {
      return res.status(400).json({ message: result.error });
    }

    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid input" });
    }
    logger.error({ err }, "What-if auto analysis failed");
    return res.status(500).json({ message: "What-if auto analysis failed. Please try again." });
  }
};

export const createAssessment = async (req: Request, res: Response) => {
  const userId = (req.session.user)?.id;
  const userEmail = req.session.user?.email;
  if (!userId) {
    return res.status(401).json({ message: "Authentication required." });
  }

  let requestFingerprint: string | undefined;
  try {
    const input = req.body;
    const safePatientName = sanitizeHtml(input.patientName, { allowedTags: [], allowedAttributes: {} }).trim();
    input.patientName = safePatientName;
    const requestId = (req as any).id as string | undefined;

    requestFingerprint = MLService.generateRequestFingerprint(input, userId);
    if (MLService.activeInferenceRequests.has(requestFingerprint)) {
      return res.status(409).json({
        message: "An identical assessment request is already being processed.",
      });
    }
    MLService.activeInferenceRequests.add(requestFingerprint);

    const queue = getAssessmentQueue();
    if (!queue) {
      const { prediction, isFallback } = await MLService.runAssessmentInference(
        input,
        requestId,
        { throwOnFailure: true },
      );

      if (!prediction || (prediction as { error?: string }).error) {
        return res.status(503).json({
          message: "ML inference returned no valid prediction.",
        });
      }

      const record = buildAssessmentRecord(input, prediction, userId, userEmail, isFallback);
      const created = await storage.createAssessment(record);

      if (
        (prediction.riskCategory === "HIGH" || Number(prediction.riskScore) > 80) &&
        userEmail
      ) {
        try {
          const alertSent = await sendCriticalRiskAlert(
            userEmail,
            created.patientName ?? "Unknown Patient",
            Number(prediction.riskScore),
            created.id,
          );
          if (!alertSent) {
            logger.error(
              { assessmentId: created.id, userEmail },
              "Critical risk alert email failed to send",
            );
          }
        } catch (alertErr) {
          logger.error(
            { err: alertErr, assessmentId: created.id, userEmail },
            "Unexpected error sending critical risk alert email",
          );
        }
      }

      const recommendations = generateRecommendations({
        ...created,
        riskCategory: created.riskCategory,
      } as any);

      return res.status(201).json({
        ...created,
        prediction: { ...prediction, disclaimer: ASSESSMENT_DISCLAIMER },
        recommendations,
        disclaimer: ASSESSMENT_DISCLAIMER,
        isFallback,
      });
    }

    const job = await queue.add("predict", {
      input,
      userId,
      userEmail,
      requestId,
    });

    return res.status(202).json({
      message: "Assessment request accepted and is being processed.",
      jobId: job.id,
      requestId,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res
        .status(400)
        .json({ message: err.issues[0]?.message ?? "Invalid input data" });
    }
    if ((err as Error).message?.includes("timed out")) {
      return res.status(503).json({
        message: "Clinical assessment timed out. Please try again.",
      });
    }
    if ((err as Error & { statusCode?: number }).statusCode === 503) {
      return res.status(503).json({
        message: (err as Error).message || "ML inference service is unavailable. Please retry shortly.",
      });
    }
    logger.error({ err }, "Assessment creation error:");
    return res
      .status(500)
      .json({ message: "Failed to create clinical assessment." });
  } finally {
    if (requestFingerprint) {
      MLService.activeInferenceRequests.delete(requestFingerprint);
    }
  }
};

export const simulateFallback = async (req: Request, res: Response) => {
  try {
    const input = req.body;
    let prediction: any;

    try {
      const result = await MLService.runAssessmentInference(input, undefined, { throwOnFailure: true });
      prediction = result.prediction;
    } catch (error: unknown) {
      if ((error as Error).message?.includes("timed out")) {
        return res.status(408).json({ message: "Clinical assessment simulation timed out." });
      }

      logger.error({ err: error }, "ML prediction simulation unavailable");
      return res.status(503).json({ message: "ML inference service is unavailable. Please retry shortly." });
    }

    logger.info({
      event: "assessment_simulation",
      userId: req.session.user?.id,
      prediction_method: prediction.prediction_method,
      model_version: prediction.model_version,
      fallback_used: prediction.fallback_used,
    }, "Assessment simulation completed");

    return res.json({
      simulatedRisk: prediction.riskScore,
      riskCategory: prediction.riskCategory,
      factorContributions: prediction.factors ?? [],
      prediction_method: prediction.prediction_method,
      model_version: prediction.model_version,
      fallback_used: prediction.fallback_used,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid input" });
    }
    logger.error({ err }, "Error creating assessment simulation");
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getPatientTrends = async (req: Request, res: Response) => {
  try {
    const patientName = Array.isArray(req.params.patientName) ? req.params.patientName[0] : req.params.patientName;
    const user = req.session.user;
    if (!user) {
      return res.status(401).json({ message: "Authentication required." });
    }
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate : undefined;
    const result = await storage.getAssessmentsByPatientName(patientName, 100, 0, user.email, startDate, endDate);
    if (result.data.length > 0 && !canAccessPatientRecord(user as any, result.data[0] as any)) {
      logAccessAttempt(
        user.id,
        "Assessment",
        result.data[0].id,
        false,
        "IDOR attempt: User not authorized to access patient trends"
      );
      return res.status(404).json({ message: "Assessment not found." });
    }
    return res.json(result);
  } catch (err) {
    logger.error({ err }, "Patient trends fetch error:");
    return res.status(500).json({ message: "Failed to fetch patient trends." });
  }
};

export const getDashboardTrends = async (req: Request, res: Response) => {
  try {
    const patientName = typeof req.query.patientName === "string" ? req.query.patientName.trim() : "";
    if (!patientName) {
      return res.status(400).json({ message: "patientName query parameter is required." });
    }
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate : undefined;
    const result = await storage.getTrendsDashboardData(patientName, startDate, endDate);
    return res.json(result);
  } catch (err) {
    logger.error({ err }, "Trends dashboard error:");
    return res.status(500).json({ message: "Failed to fetch trends dashboard data." });
  }
};

export const getJobStatus = async (req: Request, res: Response) => {
  try {
    const queue = getAssessmentQueue();
    if (!queue) {
      return res.json({ status: "failed", error: "Assessment queue is temporarily unavailable." });
    }

    const job = await queue.getJob(req.params.id as string);
    const userId = req.session?.user?.id;
    if (!userId || !job || job.data?.userId !== userId) {
      return res.json({ status: "failed", error: "Job not found" });
    }
    const state = await job.getState();
    if (state === "completed") {
      return res.json({ status: "completed", result: job.returnvalue });
    } else if (state === "failed") {
      return res.json({ status: "failed", error: job.failedReason || "Unknown failure" });
    } else {
      return res.json({ status: state });
    }
  } catch (err) {
    logger.error({ err }, "Error fetching job status");
    return res.json({ status: "failed", error: "Error fetching job status" });
  }
};

export const getAssessments = async (req: Request, res: Response) => {
  try {
    const userEmail = req.session.user?.email;
    
    const parseResult = assessmentsQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({
        message: parseResult.error.issues[0]?.message ?? "Invalid query parameters.",
      });
    }

    const params = parseResult.data;
    const result = await storage.getAssessments({
      ...params,
      createdBy: userEmail,
    });

    res.json(result);
  } catch (err) {
    logger.error({ err }, "Fetch assessments error:");
    return res.status(500).json({ message: "Failed to fetch assessments" });
  }
};

export const getBiomarkerAlerts = async (req: Request, res: Response) => {
  try {
    const userEmail = req.session.user?.email;
    // Retrieve comprehensive history for the user to analyze trends
    const all = await storage.getAssessments(1000, undefined, userEmail);
    const analyzer = await import("../services/biomarker-trend-analyzer");
    const alerts = analyzer.analyzeBiomarkerTrends({ assessments: all.data as any, lookback: 12 });
    return res.json({ alerts });
  } catch (err) {
    logger.error({ err }, "Biomarker alert error:");
    return res.status(500).json({ message: "Failed to compute biomarker alerts" });
  }
};

export const searchAssessments = async (req: Request, res: Response) => {
  try {
    const parseResult = searchQuerySchema.safeParse(req.query);

    if (!parseResult.success) {
      const rawQ = typeof req.query.q === "string" ? req.query.q : "";
      const analysis = analyzeSearchInput(rawQ);

      if (!analysis.safe) {
        logSecurityEvent(
          "SQL_INJECTION_ATTEMPT",
          "Injection-like pattern detected in search query parameter",
          req,
          {
            matchedPattern: (analysis as any).pattern,
            userId: (req.session.user)?.id,
          }
        );
      } else {
        logSecurityEvent(
          "MALFORMED_SEARCH_QUERY",
          "Search query failed validation",
          req,
          { userId: (req.session.user)?.id }
        );
      }

      return res.status(400).json({
        message:
          parseResult.error.issues[0]?.message ??
          "Invalid search parameters.",
      });
    }

    const { q, riskCategory, cursor, limit } = parseResult.data;
    const offset = cursor ? cursor : 0;
    const userEmail = req.session.user?.email;

    if (q) {
      const analysis = analyzeSearchInput(q);
      if (!analysis.safe) {
        logSecurityEvent(
          "SUSPICIOUS_SEARCH_PATTERN",
          "Validated search term contains a suspicious pattern",
          req,
          {
            matchedPattern: (analysis as any).pattern,
            userId: (req.session.user)?.id,
          }
        );
      }
    }

    const results = await storage.searchAssessments(
      q ?? "",
      userEmail,
      riskCategory,
      limit,
      offset
    );

    return res.json(results);
  } catch (err) {
    logger.error({ err }, "Assessment search error:");
    const { statusCode, message } = sanitizeDatabaseError(err);
    return res.status(statusCode).json({ message });
  }
};

export const autocompleteAssessments = async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!q || q.length < 2) {
      return res.json([]);
    }
    const userEmail = req.session.user?.email;
    const names = await storage.autocompletePatientNames(q, userEmail, 10);
    return res.json(names);
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch autocomplete suggestions" });
  }
};

export const getAssessmentById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid assessment ID." });
    }

    const user = req.session.user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const assessment = await storage.getAssessmentById(id);

    if (!assessment) {
      return res.status(404).json({ message: "Assessment not found." });
    }

    if (!canAccessPatientRecord(user as any, assessment as any)) {
      logAccessAttempt(
        (user).id,
        "Assessment",
        id,
        false,
        "IDOR attempt: User not authorized to access this patient record"
      );
      return res.status(404).json({ message: "Assessment not found." });
    }

    logAccessAttempt((user).id, "Assessment", id, true, "Authorized access");
    const recommendations = generateRecommendations({ ...assessment, riskCategory: assessment.riskCategory } as any);
    return res.json({ ...assessment, recommendations });
  } catch (err) {
    logger.error({ err }, "Assessment fetch error:");
    const { statusCode, message } = sanitizeDatabaseError(err);
    return res.status(statusCode).json({ message });
  }
};

export const deleteAssessment = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid assessment ID." });
    }

    const user = req.session.user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const assessment = await storage.getAssessmentById(id);

    if (!assessment) {
      return res.status(404).json({ message: "Assessment not found." });
    }

    if (!canAccessPatientRecord(user as any, assessment as any)) {
      logAccessAttempt(
        (user).id,
        "Assessment",
        id,
        false,
        "IDOR attempt: User not authorized to delete this patient record"
      );
      return res.status(404).json({ message: "Assessment not found." });
    }

    await storage.deleteAssessment(id);
    
    logAccessAttempt((user).id, "Assessment", id, true, "Assessment deleted successfully");
    return res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Assessment delete error:");
    const { statusCode, message } = sanitizeDatabaseError(err);
    return res.status(statusCode).json({ message });
  }
};

export const getCohortStats = async (req: Request, res: Response) => {
  try {
    const parsed = cohortQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid query parameters" });
    }

    const userEmail = req.session.user?.email;
    const params = { ...parsed.data, createdBy: userEmail };

    const stats = await storage.getCohortStats(params);
    return res.json(stats);
  } catch (err) {
    logger.error({ err }, "Cohort query failed");
    return res.status(500).json({ message: "Failed to query cohort data." });
  }
};
