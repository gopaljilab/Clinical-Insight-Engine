import React from 'react';
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";

const AdminDashboard = React.lazy(() => import("./AdminDashboard"));

const NurseDashboard = React.lazy(() => import("./NurseDashboard"));

const Dashboard = React.lazy(() => import("./Dashboard"));

export default function RoleRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </AppLayout>
    );
  }

  const role = user?.role?.toUpperCase() || "PROVIDER";

  if (role === "ADMIN") {
    return <AdminDashboard />;
  }

  if (role === "NURSE") {
    return <NurseDashboard />;
  }

  // Default for DOCTOR, PROVIDER, or others
  return <Dashboard />;
}

