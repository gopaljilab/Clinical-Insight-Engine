import React from 'react';
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { queryClient } from "@/lib/queryClient";
import { ApiClient } from "@/lib/apiClient";
import { Activity, ClipboardList, HeartPulse, LogOut, PieChart, TrendingUp, UploadCloud, User, GitCompare, Settings as SettingsIcon, Menu, X } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import { LanguageSwitcher } from "../LanguageSwitcher";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { MedicalLoader } from "@/components/ui/medical-loader";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [networkError, setNetworkError] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  useEffect(() => {
    ApiClient.get("/api/auth/me")
      .then((data: any) => { if (data) setUser(data.user); })
      .catch((error) => {
        if (error.status === 401) {
          setLocation("/");
        } else {
          setNetworkError(true);
        }
      })
      .finally(() => setChecking(false));
  }, [setLocation]);

  const WARNING_TIMEOUT = 14 * 60 * 1000; // 14 minutes
  const LOGOUT_TIMEOUT = 15 * 60 * 1000; // 15 minutes
  const warningTimerRef = useRef<number>(0);
  const logoutTimerRef = useRef<number>(0);

  const resetTimer = useCallback(() => {
    window.clearTimeout(warningTimerRef.current);
    window.clearTimeout(logoutTimerRef.current);

    warningTimerRef.current = window.setTimeout(() => {
      toast({
        title: t("auth.sessionExpiring"),
        description: t("auth.sessionExpiringDesc"),
        variant: "destructive",
      });
    }, WARNING_TIMEOUT);

    logoutTimerRef.current = window.setTimeout(() => {
      ApiClient.post("/api/auth/logout")
        .finally(() => {
          queryClient.clear();
          setLocation("/");
        });
    }, LOGOUT_TIMEOUT);
  }, [toast, t, setLocation, WARNING_TIMEOUT, LOGOUT_TIMEOUT]);

  useEffect(() => {
    if (!user) return;

    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      window.clearTimeout(warningTimerRef.current);
      window.clearTimeout(logoutTimerRef.current);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [user, resetTimer]);

  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await ApiClient.post("/api/auth/logout");
      queryClient.clear();
      setLocation("/");
    } catch (err) {
      console.error("Failed to sign out on server:", err);
      toast({
        title: "Sign out failed",
        description: "Couldn't end your session on the server. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSigningOut(false);
    }
  };

  const navItems = [
    { href: "/dashboard", label: t("nav.newAssessment"), icon: Activity },
    { href: "/history", label: t("nav.patientHistory"), icon: ClipboardList },
    { href: "/analytics", label: t("nav.providerAnalytics"), icon: PieChart },
    { href: "/import", label: t("nav.bulkImport"), icon: UploadCloud },
    { href: "/progress", label: t("nav.progressTracking"), icon: TrendingUp },
    { href: "/counterfactual-analysis", label: "Counterfactual Analysis", icon: GitCompare },
    { href: "/settings", label: "Settings", icon: SettingsIcon },
  ];

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 flex items-center justify-center">
        <MedicalLoader type="heartbeat" size="lg" className="w-8 h-8 text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  if (networkError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center p-8 rounded-2xl border border-slate-200 bg-white dark:bg-gray-900 dark:border-gray-800 shadow-sm max-w-md">
          <p className="text-lg font-bold text-slate-800 dark:text-white">{t("auth.connectionError")}</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("auth.connectionErrorDesc")}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            {t("auth.retry")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 flex flex-col md:flex-row transition-colors duration-300">
      {/* Sidebar */}
      <aside className="print:hidden w-full md:w-64 lg:w-72 bg-white dark:bg-gray-900 border-r border-slate-100 dark:border-gray-800 flex shrink-0 md:h-screen md:sticky top-0 z-10 shadow-sm shadow-slate-900/[0.02] dark:shadow-gray-950/50 transition-colors duration-300">
        <div className="flex h-full w-full flex-col justify-between">
          <div>
            <div className="px-5 py-5 border-b border-slate-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/15 hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  aria-label={t("auth.dashboardAria")}
                  title={t("auth.dashboardAria")}
                >
                  <HeartPulse className="w-5 h-5" />
                  <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-gray-900 bg-emerald-400" />
                </Link>
                <div className="flex-1 min-w-0">
                  <h1 className="text-base lg:text-lg font-black leading-tight text-[#1E293B] dark:text-gray-100 whitespace-nowrap">{t("app.title")}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">{t("app.subtitle")}</p>
                </div>
                <button
                  type="button"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
                  aria-label={isMobileNavOpen ? t("nav.closeMenu") : t("nav.openMenu")}
                  aria-expanded={isMobileNavOpen}
                  aria-controls="primary-navigation"
                  onClick={() => setIsMobileNavOpen((open) => !open)}
                >
                  {isMobileNavOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
                </button>
              </div>
              <div className="flex items-center justify-end gap-2">
                <LanguageSwitcher variant="minimal" />
                <ThemeToggle />
              </div>
            </div>

            <nav id="primary-navigation" className={cn("p-4 space-y-2 overflow-y-auto md:block", isMobileNavOpen ? "block" : "hidden")}>
              {navItems.map((item) => {
                const isActive = location === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileNavOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-bold relative",
                      isActive
                        ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 shadow-md shadow-blue-500/10 dark:shadow-blue-400/10"
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-gray-800 hover:text-[#1E293B] dark:hover:text-gray-200"
                    )}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 rounded-r-full bg-blue-600 dark:bg-blue-500" />
                    )}
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className={cn("m-4 border-t border-slate-100 dark:border-gray-800 pt-4 space-y-3 md:block", isMobileNavOpen ? "block" : "hidden")}>
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-gray-800 p-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 flex items-center justify-center text-blue-800 dark:text-blue-300 font-black text-sm border-2 border-white dark:border-gray-700 shadow-md ring-2 ring-blue-50 dark:ring-blue-900/50">
                <User className="w-5 h-5 opacity-80" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-black text-[#1E293B] dark:text-gray-100 leading-tight truncate">{user?.name || t("user.defaultName")}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">{user?.email || t("user.defaultEmail")}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={t("auth.signOutAria")}
              title={t("nav.signOut")}
            >
              {isSigningOut ? (
                <MedicalLoader type="cross" size="sm" className="w-4 h-4 mr-2" aria-hidden="true" />
              ) : (
                <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
              )}
              {isSigningOut ? t("nav.signingOut") : t("nav.signOut")}
            </button>
            <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
              {t("auth.securityNotice")}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto transition-colors duration-300">
        <div className="mx-auto w-full max-w-screen-2xl p-4 md:p-8 lg:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}


