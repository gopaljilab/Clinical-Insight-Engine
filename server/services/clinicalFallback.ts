import type { PredictionResult } from "./mlService";

/**
 * Rule-based clinical fallback calculator implementing ADA-like heuristics
 * for diabetes risk score computation when the ML daemon fails.
 *
 * Scoring rules:
 * - HbA1c >= 6.5 -> +35 points (strong diabetes indicator)
 * - HbA1c 5.7-6.4 -> +20 points (pre-diabetes)
 * - Blood glucose >= 200 -> +35 points
 * - Blood glucose 140-199 -> +20 points
 * - Blood glucose 100-139 -> +10 points
 * - BMI >= 30 -> +15 points
 * - BMI 25-29.9 -> +8 points
 * - Hypertension -> +10 points
 * - Heart disease -> +10 points
 * - Age > 45 -> +8 points, Age > 65 -> +12 points
 * - Smoking (current) -> +8 points
 * - Cap at 100. LOW < 30, MODERATE 30-59, HIGH >= 60
 */
export function calculateClinicalFallback(input: unknown): PredictionResult | PredictionResult[] {
  if (Array.isArray(input)) {
    return input.map((item) => calculateClinicalFallback(item)) as PredictionResult[];
  }

  const anyInput = (input || {}) as Record<string, unknown>;
  let points = 0;

  const factors: Array<{
    name: string;
    impact: "positive" | "negative";
    description: string;
  }> = [];

  // Age scoring: > 65 -> +12 points, > 45 -> +8 points
  const age = Number(anyInput.age) || 0;
  if (age > 65) {
    points += 12;
    factors.push({
      name: "Age > 65",
      impact: "positive",
      description: "Elderly demographic is associated with higher metabolic risk.",
    });
  } else if (age > 45) {
    points += 8;
    factors.push({
      name: "Age > 45",
      impact: "positive",
      description: "Age over 45 increases baseline diabetes risk.",
    });
  }

  // BMI scoring: >= 30 -> +15 points, 25-29.9 -> +8 points
  const bmi = Number(anyInput.bmi) || 0;
  if (bmi >= 30) {
    points += 15;
    factors.push({
      name: "Obese (BMI >= 30)",
      impact: "positive",
      description: "Elevated body mass index drives insulin resistance.",
    });
  } else if (bmi >= 25) {
    points += 8;
    factors.push({
      name: "Overweight (BMI 25-29.9)",
      impact: "positive",
      description: "Elevated BMI increases metabolic strain.",
    });
  } else if (bmi > 0 && bmi < 18.5) {
    factors.push({
      name: "Underweight (BMI < 18.5)",
      impact: "negative",
      description: "Lower body weight correlates with reduced metabolic risk.",
    });
  }

  // HbA1c scoring: >= 6.5 -> +35 points, 5.7-6.4 -> +20 points
  const hba1c = Number(anyInput.hba1cLevel ?? anyInput.hba1c) || 0;
  if (hba1c >= 6.5) {
    points += 35;
    factors.push({
      name: "Diabetic HbA1c Range",
      impact: "positive",
      description: "HbA1c level >= 6.5% falls within the diabetic range.",
    });
  } else if (hba1c >= 5.7) {
    points += 20;
    factors.push({
      name: "Prediabetic HbA1c",
      impact: "positive",
      description: "HbA1c level (5.7-6.4%) suggests impaired fasting glucose.",
    });
  }

  // Blood glucose scoring: >= 200 -> +35, 140-199 -> +20, 100-139 -> +10
  const glucose = Number(anyInput.bloodGlucoseLevel ?? anyInput.bloodGlucose ?? anyInput.glucose) || 0;
  if (glucose >= 200) {
    points += 35;
    factors.push({
      name: "Severe Hyperglycemia",
      impact: "positive",
      description: "Blood glucose >= 200 mg/dL indicates severe hyperglycemia.",
    });
  } else if (glucose >= 140) {
    points += 20;
    factors.push({
      name: "Hyperglycemia",
      impact: "positive",
      description: "Blood glucose (140-199 mg/dL) indicates elevated blood sugar.",
    });
  } else if (glucose >= 100) {
    points += 10;
    factors.push({
      name: "Elevated Fasting Glucose",
      impact: "positive",
      description: "Blood glucose (100-139 mg/dL) shows early glucose intolerance.",
    });
  }

  // Hypertension scoring: +10 points
  if (
    anyInput.hypertension === true ||
    anyInput.hypertension === 1 ||
    anyInput.hypertension === "1" ||
    anyInput.hypertension === "true"
  ) {
    points += 10;
    factors.push({
      name: "Hypertension",
      impact: "positive",
      description: "High blood pressure is a known diabetes comorbidity.",
    });
  }

  // Heart disease scoring: +10 points
  if (
    anyInput.heartDisease === true ||
    anyInput.heartDisease === 1 ||
    anyInput.heartDisease === "1" ||
    anyInput.heartDisease === "true"
  ) {
    points += 10;
    factors.push({
      name: "Heart Disease",
      impact: "positive",
      description: "Prior cardiac history links with metabolic syndrome.",
    });
  }

  // Smoking (current) scoring: +8 points
  const smoking = String(
    anyInput.smokingHistory ?? anyInput.smoking ?? ""
  ).toLowerCase().trim();
  if (smoking === "current" || smoking.includes("current")) {
    points += 8;
    factors.push({
      name: "Current Smoker",
      impact: "positive",
      description: "Current smoking is a modifiable risk factor that worsens cardiometabolic prognosis.",
    });
  }

  // Cap at 100. LOW < 30, MODERATE 30-59, HIGH >= 60
  const riskScore = Math.max(1, Math.min(100, Math.round(points)));
  let riskCategory: "LOW" | "MODERATE" | "HIGH" = "LOW";
  if (riskScore >= 60) {
    riskCategory = "HIGH";
  } else if (riskScore >= 30) {
    riskCategory = "MODERATE";
  } else {
    riskCategory = "LOW";
  }

  return {
    riskScore,
    riskCategory,
    factors:
      factors.length > 0
        ? factors
        : [
            {
              name: "Stable Profile",
              impact: "negative",
              description: "No major clinical risk drivers detected.",
            },
          ],
    clinicianAdvice:
      riskCategory === "HIGH"
        ? ["High risk. Refer for diagnostic oral glucose tolerance testing (OGTT)."]
        : riskCategory === "MODERATE"
        ? ["Moderate risk. Suggest nutritional counseling and review in 6 months."]
        : ["Low risk. Encourage standard yearly wellness checks."],
    patientAdvice:
      riskCategory === "HIGH"
        ? ["Please schedule an appointment with your clinician to check diagnostic lab ranges."]
        : riskCategory === "MODERATE"
        ? ["Making positive dietary changes and staying active helps lower type 2 diabetes risk."]
        : ["Continue maintaining a healthy, balanced lifestyle and regular physical activity."],
    confidenceInterval: `${Math.max(1, riskScore - 5)}% - ${Math.min(100, riskScore + 5)}%`,
    modelConfidence: 0.95,
  };
}
