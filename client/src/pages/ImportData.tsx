import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileText, UploadCloud, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useBulkImport } from "@/hooks/use-bulk-import";

const FILE_TYPES = ".csv,.xlsx,.xls";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const SAMPLE_CSV_ROWS = [
  "patientName,gender,age,hypertension,heartDisease,smokingHistory,bmi,hba1cLevel,bloodGlucoseLevel",
  "Sample Patient One,Female,45,0,0,never,28.5,5.7,140",
  "Sample Patient Two,Male,62,1,0,current,32.1,7.2,210",
];

function downloadSampleCSV() {
  const blob = new Blob([SAMPLE_CSV_ROWS.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sample_patient_data.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function ImportData() {
  const { preview, step, parseFile, confirmImport, reset, fileName, results, error } = useBulkImport();
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = step === "parsing" || step === "importing";
  const imported = step === "done";
  const validRows = preview?.validRows.length ?? 0;
  const issueRows = preview?.rows.filter((row) => row.errors.length || row.warnings.length) ?? [];

  function chooseFile(file?: File) {
    if (!file || busy) return;
    if (!/\.(csv|xlsx|xls)$/i.test(file.name)) {
      setFileError("Choose a CSV or Excel file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError("Choose a file smaller than 5 MB.");
      return;
    }
    setFileError("");
    void parseFile(file);
  }

  function clearFile() {
    reset();
    setFileError("");
    if (fileInput.current) fileInput.current.value = "";
    requestAnimationFrame(() => document.getElementById("choose-import-file")?.focus());
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Bulk Import</h1>
          <p className="mt-2 text-muted-foreground">Validate a CSV or Excel file before submitting its rows for risk assessment.</p>
        </div>

        <Card>
          <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold">Upload patient data</h2>
              <CardDescription className="mt-1">Use the sample template for the expected columns.</CardDescription>
            </div>
            <Button variant="outline" className="min-h-11 self-start" onClick={downloadSampleCSV}>
              <Download aria-hidden="true" /> Download CSV template
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <input
              ref={fileInput}
              type="file"
              hidden
              accept={FILE_TYPES}
              disabled={busy}
              onChange={(event) => {
                chooseFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            {!fileName ? (
              <div
                className={cn("flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/30 p-6 text-center sm:p-10", dragging && "border-primary bg-primary/5")}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
                onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); }}
              >
                <UploadCloud className="size-9 text-primary" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">Drop a CSV or Excel file here. Maximum size 5 MB.</p>
                <Button id="choose-import-file" type="button" className="min-h-11" onClick={() => fileInput.current?.click()}>Choose file</Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
                <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="min-w-0 flex-1 break-all text-sm font-semibold">{fileName}</p>
                <Button type="button" size="icon" variant="ghost" className="size-11 shrink-0" aria-label="Remove file" disabled={busy} onClick={clearFile}><X aria-hidden="true" /></Button>
              </div>
            )}

            {busy && (
              <p role="status" className="text-sm text-muted-foreground">
                {step === "parsing" ? "Reading and validating the file…" : "Processing assessments…"}
              </p>
            )}
            {(fileError || error) && (
              <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{fileError || error}
              </p>
            )}
            {preview && !imported && (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <h3 className="font-semibold">Import preview</h3>
                <p className="text-sm text-muted-foreground">
                  {validRows} ready to import · {preview.invalidRows.length} invalid
                </p>
                {issueRows.length > 0 && (
                  <ul className="space-y-2 text-sm">
                    {issueRows.slice(0, 8).map((row) => (
                      <li key={row.rowNumber}><strong>Row {row.rowNumber}</strong> {row.errors.concat(row.warnings).join(" ")}</li>
                    ))}
                    {issueRows.length > 8 && <li className="text-muted-foreground">{issueRows.length - 8} more rows have issues.</li>}
                  </ul>
                )}
                {validRows > 0 && step === "validating" && (
                  <Button className="min-h-11" onClick={() => void confirmImport()}>Import {validRows} {validRows === 1 ? "assessment" : "assessments"}</Button>
                )}
              </div>
            )}
            {imported && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" /> {results.length} {results.length === 1 ? "assessment imported" : "assessments imported"}
              </div>
            )}
          </CardContent>
        </Card>

        {imported && results.length > 0 && (
          <Card>
            <CardHeader><h2 className="text-xl font-semibold">Import results</h2></CardHeader>
            <CardContent>
              <div role="region" aria-label="Imported assessments" tabIndex={0} className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>{["Patient", "Risk category", "Risk score"].map((label) => <th key={label} scope="col" className="p-3">{label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {results.map((assessment) => (
                      <tr key={assessment.id} className="border-b border-border">
                        <td className="p-3 font-medium">{assessment.patientName}</td>
                        <td className="p-3">{assessment.riskCategory}</td>
                        <td className="p-3">{assessment.riskScore}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
