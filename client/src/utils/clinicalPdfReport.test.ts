import { afterEach, describe, expect, it, vi } from "vitest";
import { jsPDF } from "jspdf";
import {
  PdfDocument,
  downloadClinicalAssessmentPdf,
  downloadPatientHandoutPdf,
  downloadPatientSummaryPdf,
  preparePatientSummaryReport,
  type PatientSummaryAssessment,
} from "./clinicalPdfReport";

const baseAssessment: PatientSummaryAssessment = {
  id: 1,
  patientName: "Jane Doe",
  gender: "Female",
  age: 52,
  createdAt: "2026-01-01T10:00:00.000Z",
  riskScore: 22,
  riskCategory: "LOW",
  bmi: 25.2,
  hba1cLevel: 6.1,
  bloodGlucoseLevel: 105,
  hypertension: false,
  heartDisease: false,
  smokingHistory: "never",
  factors: [
    {
      name: "BMI",
      impact: "positive",
      description: "BMI increased risk.",
    },
  ],
};

describe("preparePatientSummaryReport", () => {
  it("sorts patient history and summarizes latest assessment details", () => {
    const summary = preparePatientSummaryReport([
      baseAssessment,
      {
        ...baseAssessment,
        id: 2,
        createdAt: "2026-03-01T10:00:00.000Z",
        riskScore: 18,
        riskCategory: "LOW",
        bmi: 24.1,
        hba1cLevel: 5.8,
        bloodGlucoseLevel: 98,
      },
    ]);

    expect(summary.patientName).toBe("Jane Doe");
    expect(summary.latest?.id).toBe(2);
    expect(summary.assessmentCount).toBe(2);
    expect(summary.historyRows[0][1]).toBe("18.0%");
    expect(summary.trendSummary).toContain("Risk score: decreased by 4.0% from first to latest assessment.");
    expect(summary.trendSummary).toContain("BMI: decreased by 1.1 from first to latest assessment.");
  });

  it("handles a single assessment without failing trend preparation", () => {
    const summary = preparePatientSummaryReport([baseAssessment]);

    expect(summary.assessmentCount).toBe(1);
    expect(summary.latestRows).toContainEqual(["Assessments Reviewed", "1"]);
    expect(summary.trendSummary).toContain("Risk score: remained stable by 0.0% from first to latest assessment.");
  });

  it("handles empty or missing patient fields gracefully", () => {
    const summary = preparePatientSummaryReport([
      {
        ...baseAssessment,
        patientName: "",
        gender: "",
        age: undefined as unknown as number,
        riskScore: undefined as unknown as number,
      },
    ]);

    expect(summary.patientName).toBe("Unknown Patient");
    expect(summary.demographics).toContainEqual(["Gender", "N/A"]);
    expect(summary.demographics).toContainEqual(["Age", "N/A"]);
    expect(summary.latestRows).toContainEqual(["Latest Risk Score", "N/A"]);
  });

  it("deduplicates recent risk factors by name", () => {
    const factors = JSON.stringify([
      { name: "BMI", impact: "positive", description: "BMI risk." },
      { name: "HbA1c Level", impact: "positive", description: "Glucose control risk." },
    ]);

    const summary = preparePatientSummaryReport([
      { ...baseAssessment, id: 2, createdAt: "2026-02-01T10:00:00.000Z", factors },
      { ...baseAssessment, id: 1, factors },
    ]);

    expect(summary.recentFactors.map((factor) => factor.name)).toEqual(["BMI", "HbA1c Level"]);
  });
});

describe("PdfDocument and PDF export generators", () => {
  const originalSave = (jsPDF.API as any).save;

  afterEach(() => {
    (jsPDF.API as any).save = originalSave;
    vi.restoreAllMocks();
  });

  function captureSavedPdf() {
    const saved: Array<{ filename: string; bytes: string; y: number; pageCount: number }> = [];
    (jsPDF.API as any).save = function (filename: string) {
      saved.push({
        filename,
        bytes: this.output(),
        y: (this as any).y,
        pageCount: this.getNumberOfPages(),
      });
      return this;
    };
    return saved;
  }

  it("supports fluent text, hex-color line, and hex-fill rect helpers without shadowing errors", () => {
    const doc = new PdfDocument({ unit: "pt", format: "letter" });
    const initialY = doc.y;

    doc.text("Header Line", 40, { size: 12, font: "bold", color: "#0f172a" });
    expect(doc.y).toBeGreaterThan(initialY);

    expect(() => doc.line(40, doc.y, 500, doc.y, "#e2e8f0")).not.toThrow();
    expect(() => doc.rect(40, doc.y + 4, 200, 24, "#f8fafc")).not.toThrow();

    const pdfOutput = doc.output();
    expect(pdfOutput.startsWith("%PDF-1.")).toBe(true);
  });

  it("generates a valid clinical assessment PDF when invoked directly (including History row shape)", () => {
    const saved = captureSavedPdf();

    downloadClinicalAssessmentPdf({
      ...baseAssessment,
      id: 42,
      patientName: "Rakesh",
      age: 17,
      gender: "Male",
      bmi: 26,
      hba1cLevel: 5,
      bloodGlucoseLevel: 130,
      hypertension: true,
      heartDisease: false,
      smokingHistory: "former",
      riskScore: 15.3,
      riskCategory: "LOW",
      factors: JSON.stringify([
        { name: "Hypertension", impact: "positive", description: "Increases risk.", logOdds: 0.41 },
        { name: "Age", impact: "negative", description: "Younger baseline.", logOdds: -0.62 },
      ]),
      explanation: {
        summary: "Clinical summary statement.",
        clinicianSummary: "Clinician follow-up overview.",
        topContributors: [
          { name: "Hypertension", impact: "positive", description: "Elevated resting pressure contribution.", strength: 74 },
        ],
      },
      recommendations: [
        { id: "r1", title: "Recheck Lab Panel", description: "Order repeat fasting glucose.", urgency: "high" },
        { id: "r2", title: "Maintain Routine Activity" },
      ],
    } as any);

    expect(saved).toHaveLength(1);
    expect(saved[0].filename).toBe("ehr-clinical-report-Rakesh-42.pdf");
    expect(saved[0].bytes.startsWith("%PDF-1.")).toBe(true);
    expect(saved[0].bytes.length).toBeGreaterThan(1000);
  });

  it("generates a valid longitudinal patient summary PDF with forward y progression", () => {
    const saved = captureSavedPdf();

    downloadPatientSummaryPdf([
      baseAssessment,
      {
        ...baseAssessment,
        id: 2,
        createdAt: "2026-03-01T10:00:00.000Z",
        riskScore: 18,
      },
    ]);

    expect(saved).toHaveLength(1);
    expect(saved[0].filename).toBe("patient-longitudinal-summary-Jane-Doe.pdf");
    expect(saved[0].bytes.startsWith("%PDF-1.")).toBe(true);
    expect(saved[0].pageCount).toBeGreaterThanOrEqual(2);
    expect(saved[0].y).toBeGreaterThanOrEqual(40);
  });

  it("generates a valid patient handout PDF even when riskCategory is missing", () => {
    const saved = captureSavedPdf();

    downloadPatientHandoutPdf(
      { ...baseAssessment, riskCategory: undefined } as any,
      [{ name: "BMI", impact: "positive", description: "Weight marker" }],
      ["Discuss follow-up screening with your provider."],
      (key) => key,
    );

    expect(saved).toHaveLength(1);
    expect(saved[0].filename).toBe("patient-handout-jane-doe-1.pdf");
    expect(saved[0].bytes.startsWith("%PDF-1.")).toBe(true);
  });
});
