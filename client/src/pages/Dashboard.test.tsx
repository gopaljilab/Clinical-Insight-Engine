import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard";

const mockCreateAssessment = vi.fn();

vi.mock("@/components/layout/AppLayout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/SmartFhirConnect", () => ({
  SmartFhirConnect: () => null,
}));

vi.mock("@/hooks/use-assessments", () => ({
  useAssessments: () => ({ data: { data: [] } }),
  useCreateAssessment: () => ({
    mutate: mockCreateAssessment,
    isPending: false,
    error: null,
  }),
}));

vi.mock("@/components/AssessmentResult", () => ({
  AssessmentResult: ({
    assessment,
    onClearResult,
  }: {
    assessment: { patientName?: string };
    onClearResult?: () => void;
  }) => (
    <div data-testid="assessment-result-mock">
      <span>Result for {assessment.patientName}</span>
      <button type="button" onClick={onClearResult}>
        Clear Result Mock
      </button>
    </div>
  ),
}));

vi.mock("@/lib/apiClient", () => ({
  ApiClient: {
    post: vi.fn().mockRejectedValue(new Error("preview skipped in unit test")),
  },
}));

describe("Dashboard Redesign 2.0 layout & state transitions", () => {
  beforeEach(() => {
    localStorage.clear();
    mockCreateAssessment.mockReset();
    window.scrollTo = vi.fn();
  });

  it("shows a pending risk preview and only classifies a valid BMI", () => {
    render(<Dashboard />);
    const bmi = screen.getByRole("spinbutton", { name: /body mass index/i });

    expect(screen.getByText("Awaiting required inputs")).toBeInTheDocument();
    expect(screen.queryByText(/BMI category:/i)).not.toBeInTheDocument();

    fireEvent.change(bmi, { target: { value: "0" } });
    expect(screen.queryByText(/BMI category:/i)).not.toBeInTheDocument();

    fireEvent.change(bmi, { target: { value: "24" } });
    expect(screen.getByText("BMI category: Healthy weight")).toBeInTheDocument();

    fireEvent.change(bmi, { target: { value: "" } });
    expect(screen.queryByText(/BMI category:/i)).not.toBeInTheDocument();
  });

  it("organizes inputs into 4 clinical sections with completion progress and switches to full-width State B on submit", async () => {
    mockCreateAssessment.mockImplementation((values, options) => {
      options?.onSuccess?.({
        id: 101,
        ...values,
        riskScore: "38.4",
        riskCategory: "MODERATE",
        bmi: String(values.bmi),
        hba1cLevel: String(values.hba1cLevel),
        bloodGlucoseLevel: String(values.bloodGlucoseLevel),
      });
    });

    render(<Dashboard />);

    expect(screen.getByText("1. Patient Information")).toBeInTheDocument();
    expect(screen.getByText("2. Clinical Vitals")).toBeInTheDocument();
    expect(screen.getByText("3. Medical History")).toBeInTheDocument();
    expect(screen.getByText("4. Optional Clinical Parameters")).toBeInTheDocument();
    expect(screen.getByText(/\/7 core fields/)).toBeInTheDocument();
    expect(document.getElementById("assessment-form")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("e.g., John Doe"), { target: { value: "Jane Rivera" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 45 years"), { target: { value: "48" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 24.5 kg/m²"), { target: { value: "27.4" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 5.7%"), { target: { value: "6.1" } });
    fireEvent.change(screen.getByPlaceholderText("e.g. 140 mg/dL"), { target: { value: "136" } });

    expect(screen.getByText("7/7 core fields")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Run Risk Assessment/i }));

    await waitFor(() => expect(screen.getByTestId("assessment-result-mock")).toBeInTheDocument());

    // State B: form column is unmounted rather than leaving an empty left column
    expect(document.getElementById("assessment-form")).toBeNull();
    expect(screen.getByRole("button", { name: /Edit Inputs/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /New Assessment/i })).toBeInTheDocument();

    // Edit Inputs returns to the form while preserving existing entered values
    fireEvent.click(screen.getByRole("button", { name: /Edit Inputs/i }));
    expect(document.getElementById("assessment-form")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g., John Doe")).toHaveValue("Jane Rivera");
    expect(screen.getByText(/Editing inputs with your existing values preserved/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Back to Result/i }));
    expect(document.getElementById("assessment-form")).toBeNull();

    // New Assessment clears the result and resets the form
    fireEvent.click(screen.getByRole("button", { name: /New Assessment/i }));
    expect(document.getElementById("assessment-form")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g., John Doe")).toHaveValue("");
  });
});
