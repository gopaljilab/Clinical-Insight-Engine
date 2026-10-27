CREATE INDEX IF NOT EXISTS assessments_patient_name_idx ON assessments (patient_name);
CREATE INDEX IF NOT EXISTS assessments_risk_category_idx ON assessments (risk_category);
CREATE INDEX IF NOT EXISTS assessments_created_at_idx ON assessments (created_at DESC);
CREATE INDEX IF NOT EXISTS assessments_created_by_idx ON assessments (created_by);
