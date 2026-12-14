import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ApiClient } from "@/lib/apiClient";
import { SMART_FHIR_SANDBOX_ISSUER, type SmartFhirPrefill } from "@shared/smartFhir";
import { Loader2, Link as LinkIcon, Database } from "lucide-react";

type ParsedFhirResponse = { status: string; data?: { assessment: SmartFhirPrefill } };

async function loadPatientInputs(): Promise<SmartFhirPrefill> {
  const { default: fhirClient } = await import("fhirclient");
  const client = await fhirClient.oauth2.ready();
  if (!client.patient.id) throw new Error("Select a patient in the SMART sandbox and try again.");

  const query = new URLSearchParams({ patient: client.patient.id });
  const [patient, observations, documents] = await Promise.all([
    client.patient.read(),
    client.request(`Observation?${query}`),
    client.request(`DocumentReference?${query}`).catch(() => null),
  ]);

  const bundle = {
    resourceType: "Bundle",
    type: "collection",
    entry: [{ resource: patient }, ...(observations.entry ?? []), ...(documents?.entry ?? [])],
  };

  const response: ParsedFhirResponse = await ApiClient.post("/api/ingest/fhir/parse", bundle);
  if (response.status !== "success" || !response.data?.assessment) throw new Error("Could not parse the FHIR data.");
  return response.data.assessment;
}

interface SmartFhirConnectProps {
  onDataLoaded: (data: SmartFhirPrefill) => void;
}

export function SmartFhirConnect({ onDataLoaded }: SmartFhirConnectProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const { toast } = useToast();
  const onDataLoadedRef = useRef(onDataLoaded);
  const callbackRequest = useRef<Promise<SmartFhirPrefill>>();

  useEffect(() => {
    onDataLoadedRef.current = onDataLoaded;
  }, [onDataLoaded]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!callbackRequest.current && !params.has("state") && !params.has("code")) return;

    let active = true;
    setIsLoading(true);
    callbackRequest.current ??= loadPatientInputs();
    void callbackRequest.current
      .then((data) => {
        if (!active) return;
        onDataLoadedRef.current(data);
        setIsConnected(true);
        toast({
          title: "Data Synced",
          description: "Review the imported fields and enter any missing values before running the assessment.",
        });
      })
      .catch(() => {
        if (!active) return;
        toast({
          title: "EHR Connection Failed",
          description: "Could not load a patient from the SMART sandbox. Connect again and select a sample patient.",
          variant: "destructive",
        });
      })
      .finally(() => {
        if (!active) return;
        const url = new URL(window.location.href);
        for (const parameter of ["code", "state", "error", "error_description"]) {
          url.searchParams.delete(parameter);
        }
        window.history.replaceState(window.history.state, "", url);
        setIsLoading(false);
      });

    return () => { active = false; };
  }, [toast]);

  const handleConnect = async () => {
    setIsLoading(true);
    try {
      const { default: fhirClient } = await import("fhirclient");
      await fhirClient.oauth2.authorize({
        clientId: "clinical-insight-engine-app",
        scope: "patient/Patient.read patient/Observation.read patient/DocumentReference.read launch/patient openid fhirUser",
        iss: SMART_FHIR_SANDBOX_ISSUER,
        redirectUri: window.location.pathname,
        pkceMode: "required",
      });
    } catch {
      toast({
        title: "Could not start SMART on FHIR",
        description: "The SMART sandbox could not be reached or the connection could not be started. Try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  if (isConnected) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded-lg border border-emerald-200 dark:border-emerald-900 text-sm font-bold w-max">
        <Database className="w-4 h-4" />
        SMART sandbox data imported
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-950/50"
      onClick={handleConnect}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <LinkIcon className="w-4 h-4" />
      )}
      {isLoading ? "Connecting..." : "Connect SMART on FHIR sandbox"}
    </Button>
  );
}
