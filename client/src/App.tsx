import React from 'react';
import { Suspense, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import AdminDashboard from "./pages/AdminDashboard";
import ProgressTracking from "./pages/ProgressTracking";
import Settings from "./pages/Settings";
import RoleRouter from "./pages/RoleRouter";

const ImportData = React.lazy(() => import("./pages/ImportData"));
const ModelMonitoring = React.lazy(() => import("./pages/ModelMonitoring"));
const CounterfactualAnalysis = React.lazy(() => import("./pages/CounterfactualAnalysis"));
const CohortDiscovery = React.lazy(() => import("./pages/CohortDiscovery"));

import LoginPage from "./pages/LoginPage";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Terms from "./pages/Terms";
import MyHealth from "./pages/MyHealth";
import PatientLogin from "./pages/PatientLogin";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoadingScreen } from "./components/LoadingScreen";
import { fetchCsrfToken } from "./lib/apiClient";
import { ThemeProvider } from "./components/ThemeProvider";
import { Loader2 } from "lucide-react";
import "./i18n";

const LazyFallback = (
  <div className="flex items-center justify-center h-64">
    <Loader2 className="animate-spin w-8 h-8 text-primary" />
  </div>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/dashboard">
        <ProtectedRoute>
          <RoleRouter />
        </ProtectedRoute>
      </Route>
      <Route path="/analytics">
        <ProtectedRoute>
          <Analytics />
        </ProtectedRoute>
      </Route>
      <Route path="/import">
        <ProtectedRoute>
          <Suspense fallback={LazyFallback}>
            <ImportData />
          </Suspense>
        </ProtectedRoute>
      </Route>
      <Route path="/history">
        <ProtectedRoute>
          <History />
        </ProtectedRoute>
      </Route>
      <Route path="/admin">
        <ProtectedRoute requireAdmin>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/model-monitoring">
        <ProtectedRoute requireAdmin>
          <Suspense fallback={LazyFallback}>
            <ModelMonitoring />
          </Suspense>
        </ProtectedRoute>
      </Route>
      <Route path="/progress">
        <ProtectedRoute>
          <ProgressTracking />
        </ProtectedRoute>
      </Route>
      <Route path="/counterfactual-analysis">
        <ProtectedRoute>
          <Suspense fallback={LazyFallback}>
            <CounterfactualAnalysis />
          </Suspense>
        </ProtectedRoute>
      </Route>
      <Route path="/cohort-discovery">
        <ProtectedRoute>
          <Suspense fallback={LazyFallback}>
            <CohortDiscovery />
          </Suspense>
        </ProtectedRoute>
      </Route>
      <Route path="/cohort">
        <ProtectedRoute>
          <Suspense fallback={LazyFallback}>
            <CohortDiscovery />
          </Suspense>
        </ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute>
          <Settings />
        </ProtectedRoute>
      </Route>
      <Route path="/login" component={LoginPage} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/privacy-policy" component={PrivacyPolicy} />
      <Route path="/terms" component={Terms} />
      <Route path="/patient-login" component={PatientLogin} />
      <Route path="/my-health" component={MyHealth} />
      <Route component={NotFound} />
    </Switch>
  );
}
function App() {
  useEffect(() => {
    fetchCsrfToken().catch(() => {});
  }, []);

  return (
    <ThemeProvider defaultTheme="system" storageKey="theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <ErrorBoundary>
            <Suspense fallback={<LoadingScreen />}>
              <Router />
            </Suspense>
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
export default App;

