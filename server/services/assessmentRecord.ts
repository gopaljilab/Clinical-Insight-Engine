import type { PredictionResult } from "./mlService";

export const ASSESSMENT_DISCLAIMER =
  "DISCLAIMER: This is a clinical decision support tool and is not a medical diagnosis. Please consult with a healthcare professional for clinical decisions.";

/** Build a normalized database insertion payload for a scored clinical assessment. */
export function buildAssessmentRecord(
  input: Record<string, any>,
  prediction: PredictionResult,
  userId: string,
  userEmail?: string,
  isFallback = false,
) {
  return {
    patientName: input.patientName ?? "Unknown Patient",
    gender: input.gender,
    age: input.age,
    hypertension: Boolean(input.hypertension),
    heartDisease: Boolean(input.heartDisease),
    smokingHistory: input.smokingHistory,
    bmi: input.bmi,
    hba1cLevel: input.hba1cLevel,
    bloodGlucoseLevel: input.bloodGlucoseLevel,
    insulin: input.insulin ?? null,
    skinThickness: input.skinThickness ?? null,
    riskScore: Number(prediction.riskScore),
    riskCategory: prediction.riskCategory,
    factors: prediction.factors ?? [],
    confidenceInterval: prediction.confidenceInterval ?? null,
    modelConfidence:
      prediction.modelConfidence == null ? null : Number(prediction.modelConfidence),
    predictionMethod:
      prediction.prediction_method ?? (isFallback ? "rule_based" : "ml_model"),
    modelVersion: prediction.model_version ?? null,
    fallbackUsed: prediction.fallback_used ?? isFallback,
    ownerId: userId,
    createdBy: userEmail || userId,
    userId,
  };
}
