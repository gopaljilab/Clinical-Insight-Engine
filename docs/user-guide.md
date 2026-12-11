# User guide

Clinical Insight Engine is an educational and research prototype. Use synthetic names, contact details, measurements, and files throughout the workspace.

## Accounts

- **Clinicians** sign in through **Login**. Complete email verification if prompted. Use **Forgot password** and the emailed reset link to choose a new password.
- **Patients** use the separate **Patient Portal** to register, verify their email with a one-time code, and sign in. A portal account sees assessments shared with that account.
- **Administrators** have access to admin tools, including user management, audit logs, queue health, and model monitoring.

## New assessment

1. Enter a synthetic patient name, age, gender, and smoking history.
2. Enter BMI in kg/m², HbA1c in percent, and blood glucose in mg/dL. Record hypertension and heart disease status. Insulin and skin thickness are optional.
3. Review the **Real-Time Risk Panel**. It shows a pending state until the required values pass validation.
4. Select **Run Risk Assessment** to save a result. If the backend queues the request, wait for processing to finish.
5. Use **Clinician View** to inspect the modeled score and contributing factors. **Patient View** summarizes the result in plain language. Download a single-assessment PDF from the results or History.

A contribution describes how an input affects the model's estimate for that record. The preview and what-if estimates are for exploring model behavior.

## Assessment History

Search by name or apply filters for risk category, gender, age, and date. Sort and page through matching records. History CSV and PDF exports include the records on the current filtered page. Open a record to review its result, edit its clinical note, or manage portal access. Open a patient's assessment history to compare two records. **Progress Tracking** shows measurements and scores over time.

## Bulk import

1. Open **Bulk Import** and download the template for the expected column names.
2. Choose a `.csv`, `.xlsx`, or `.xls` file up to 5 MB.
3. Review the preview. Rows with errors are excluded. Review warnings about repeated names or values that look like spreadsheet formulas before confirming.
4. Confirm the import. Follow the progress display through completion, including any queue processing.
5. Review the results and use **Assessment History** to find the saved records. Correct flagged rows before retrying those rows.

## Analysis and preferences

- **Provider Analytics** summarizes records in the provider workspace.
- **Counterfactual Analysis** recomputes estimates for hypothetical input changes using the selected assessment.
- **Cohort Discovery** filters accessible records by demographics, measurements, risk category, and comorbidities. The summaries reflect the selected filters.
- **Settings** and the sidebar display controls give access to workspace preferences, language, and theme.

## Share an assessment to the patient portal

1. Have the patient verify their portal email.
2. In **Assessment History**, open the assessment's **Share to portal** action and confirm the intended recipient's verified email.
3. The patient opens **My Health** to see the shared assessment and associated trends.
4. Use **Manage sharing** on that assessment to revoke access. Revoke the current share before changing the recipient.

Patient portal access is linked to the verified account. Matching names across records do not grant access. See [portal access and database policies](security/postgres-rls.md#patient-enrollment-and-sharing).
