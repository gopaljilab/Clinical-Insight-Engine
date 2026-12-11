import React from 'react';
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { queryClient } from "@/lib/queryClient";
import { ApiClient } from "@/lib/apiClient";
import { Activity, ClipboardList, HeartPulse, LogOut, PieChart, TrendingUp, UploadCloud, User, GitCompare, Brain, Users, Settings as SettingsIcon, Menu, X } from "lucide-react";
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
  const [user, setUser] = useState<{ email: string; name?: string; role?: string } | null>(null);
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

  const role = user?.role?.toUpperCase();
  const navGroups = [
    {
      label: "Workspace",
      items: [
        { href: "/dashboard", label: role === "ADMIN" ? "Admin Dashboard" : role === "NURSE" ? "Patient Queue" : t("nav.newAssessment"), icon: Activity },
      ],
    },
    {
      label: "Patients",
      items: [
        { href: "/history", label: t("nav.patientHistory"), icon: ClipboardList },
        { href: "/progress", label: t("nav.progressTracking"), icon: TrendingUp },
      ],
    },
    {
      label: "Intelligence",
      items: [
        { href: "/analytics", label: t("nav.providerAnalytics"), icon: PieChart },
        { href: "/counterfactual-analysis", label: "Counterfactual Analysis", icon: GitCompare },
        { href: "/cohort-discovery", label: "Cohort Discovery", icon: Users },
        ...(role === "ADMIN" ? [{ href: "/admin/model-monitoring", label: "Model Monitoring", icon: Brain }] : []),
      ],
    },
    {
      label: "Data Management",
      items: [
        { href: "/import", label: t("nav.bulkImport"), icon: UploadCloud },
      ],
    },
    {
      label: "Preferences",
      items: [
        { href: "/settings", label: "Settings", icon: SettingsIcon },
      ],
    },
  ];

  useEffect(() => {
    const desktop = window.matchMedia?.("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setIsMobileNavOpen(false);
    };
    desktop?.addEventListener("change", closeOnDesktop);
    return () => desktop?.removeEventListener("change", closeOnDesktop);
  }, []);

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

  const renderSidebar = (mobile: boolean) => (
    <div className="flex h-full w-full flex-col lg:sticky lg:top-0 lg:h-dvh">
      <div className="shrink-0 space-y-3 border-b border-slate-200/80 px-4 py-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2.5">
          <Link
            href="/dashboard"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center gap-2.5 min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label={t("auth.dashboardAria")}
            title={t("auth.dashboardAria")}
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
              <HeartPulse className="w-4.5 h-4.5" aria-hidden="true" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-[#0F172A] dark:text-slate-100 truncate">{t("app.title")}</p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-medium truncate">{t("app.subtitle")}</p>
            </div>
          </Link>
          {mobile && (
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={t("nav.closeMenu")}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          )}
        </div>
        <div className="hidden items-center justify-between gap-2 pt-0.5 lg:flex">
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
            Display
          </span>
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher variant="minimal" />
            <ThemeToggle />
          </div>
        </div>
      </div>

      <nav aria-label="Main navigation" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = location === item.href
                  || (item.href === "/dashboard" && role === "ADMIN" && location === "/admin")
                  || (item.href === "/cohort-discovery" && location === "/cohort");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setIsMobileNavOpen(false)}
                    className={cn(
                      "group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      isActive
                        ? "bg-blue-50/90 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300 font-semibold border border-blue-200/70 dark:border-blue-800/60"
                        : "font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-[#0F172A] dark:hover:text-slate-100 border border-transparent"
                    )}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#2563EB] dark:bg-blue-400"
                      />
                    )}
                    <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#2563EB] dark:text-blue-400" : "text-slate-600 dark:text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300")} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 space-y-2.5 border-t border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-2.5">
          <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/80 flex items-center justify-center text-[#2563EB] dark:text-blue-400 shrink-0 border border-blue-200/60 dark:border-blue-800">
            <User className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 leading-tight truncate">{user?.name || t("user.defaultName")}</span>
            <span className="text-xs text-[#64748B] dark:text-slate-400 truncate">{user?.email || t("user.defaultEmail")}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 min-h-[38px] text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg border border-transparent hover:border-red-200/60 dark:hover:border-red-900/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={t("auth.signOutAria")}
          title={t("nav.signOut")}
        >
          {isSigningOut ? (
            <MedicalLoader type="cross" size="sm" className="w-4 h-4" aria-hidden="true" />
          ) : (
            <LogOut className="w-4 h-4" aria-hidden="true" />
          )}
          {isSigningOut ? t("nav.signingOut") : t("nav.signOut")}
        </button>
        <p className="text-center text-[10px] text-slate-600 dark:text-slate-400 font-medium px-1">
          {t("auth.securityNotice")}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        Skip to main content
      </a>
      <Dialog.Root open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                aria-label={t("nav.openMenu")}
              >
                <Menu aria-hidden="true" className="h-5 w-5" />
              </button>
            </Dialog.Trigger>
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="truncate text-sm font-bold text-[#0F172A] dark:text-slate-100">
                {t("app.title")}
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher variant="minimal" />
            <ThemeToggle />
          </div>
        </header>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[1px] lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[calc(100vw-2rem)] border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 lg:hidden"
          >
            <Dialog.Title className="sr-only">{t("nav.openMenu")}</Dialog.Title>
            {renderSidebar(true)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <aside aria-label="Sidebar navigation" className="hidden w-60 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block print:hidden">
        {renderSidebar(false)}
      </aside>

      <main id="workspace-content" tabIndex={-1} className="min-w-0 flex-1 transition-colors duration-200">
        <div className="mx-auto w-full max-w-screen-2xl px-4 py-5 sm:px-6 lg:py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
