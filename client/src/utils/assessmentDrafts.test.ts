import { afterEach, expect, it } from "vitest";
import { purgeLegacyAssessmentDrafts } from "./assessmentDrafts";

afterEach(() => localStorage.clear());

it("removes identified drafts from older releases and preserves unrelated settings", () => {
  localStorage.setItem("clinical-insight:assessment-draft:anonymous", "old draft");
  localStorage.setItem("clinical-insight:assessment-draft:clinician", "old draft");
  localStorage.setItem("clinical-insight-assessment-draft", "old History reload");
  localStorage.setItem("theme", "dark");

  purgeLegacyAssessmentDrafts();

  expect(localStorage.getItem("clinical-insight:assessment-draft:anonymous")).toBeNull();
  expect(localStorage.getItem("clinical-insight:assessment-draft:clinician")).toBeNull();
  expect(localStorage.getItem("clinical-insight-assessment-draft")).toBeNull();
  expect(localStorage.getItem("theme")).toBe("dark");
});
