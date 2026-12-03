import { Router } from "express";
import { logger } from "../logger";
import { z } from "zod";
import { randomUUID } from "crypto";
import { requireAuth, requireVerified } from "../auth";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { MLService } from "../services/mlService";
import { buildAssessmentRecord } from "../services/assessmentRecord";
import { validateDTO } from "../middleware/validateDTO";
import { mlLimiter } from "../middleware/rateLimit";

const mlRouter = Router();

mlRouter.post(
  "/bulk",
  requireAuth,
  requireVerified,
  mlLimiter,
  validateDTO(z.object({ assessments: z.array(api.assessments.create.input) })),
  async (req, res) => {
    const userId = (req.session.user as any)?.id;
    const userEmail = req.session.user?.email;
    if (!userId || !userEmail) {
      return res.status(401).json({ message: "api.errors.authRequired" });
    }

    let requestFingerprint: string | null = null;
    const batchId = randomUUID();

    try {
      const input = req.body.assessments;
      if (!Array.isArray(input) || input.length === 0) {
        return res.status(400).json({ message: "api.errors.assessmentsArrayRequired" });
      }

      requestFingerprint = MLService.generateRequestFingerprint(input, userId);
      if (MLService.activeInferenceRequests.has(requestFingerprint)) {
        return res.status(409).json({ message: "api.errors.bulkProcessing" });
      }
      MLService.activeInferenceRequests.add(requestFingerprint);

      const { getAssessmentQueue } = await import("../queue");
      const assessmentQueue = getAssessmentQueue();
      if (!assessmentQueue) {
        const CHUNK_SIZE = 50;
        const createdAssessments = [];

        for (let i = 0; i < input.length; i += CHUNK_SIZE) {
          const chunk = input.slice(i, i + CHUNK_SIZE);
          const { predictions, isFallback } = await MLService.runAssessmentInferenceBatch(
            chunk,
            batchId,
            { throwOnFailure: true },
          );
          const chunkCreated = await Promise.all(
            chunk.map((item: Record<string, any>, idx: number) =>
              storage.createAssessment(
                buildAssessmentRecord(item, predictions[idx], userId, userEmail, isFallback),
              ),
            ),
          );
          createdAssessments.push(...chunkCreated);
        }

        return res.status(201).json({
          message: "api.messages.bulkCompleted",
          assessments: createdAssessments,
          count: createdAssessments.length,
          batchId,
        });
      }

      const job = await assessmentQueue.add("predictBatch", {
        assessments: input,
        userId,
        batchId
      });

      return res.status(202).json({ 
        message: "api.messages.bulkRequestAccepted", 
        jobId: job.id, 
        batchId 
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "api.errors.invalidBulkFormat" });
      }
      if ((err as Error & { statusCode?: number }).statusCode === 503) {
        return res.status(503).json({ message: "ML inference service is unavailable. Please retry shortly." });
      }
      logger.error({ err, batchId }, "Bulk create error");
      return res.status(500).json({ message: "api.errors.failedToQueueBulk" });
    } finally {
      if (requestFingerprint) {
        MLService.activeInferenceRequests.delete(requestFingerprint);
      }
    }
  }
);

export default mlRouter;
