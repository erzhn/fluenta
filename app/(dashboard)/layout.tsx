"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ToastContainer } from "@/components/ui/Toast";
import { InlineScript } from "@/components/InlineScript";
import { Logo } from "@/components/Logo";
import { ProfileProvider, useProfile } from "@/components/ProfileProvider";
import { FIRST_PAINT_SCRIPT, guestListFits } from "@/lib/first-paint";
import { studyClock } from "@/lib/study-time";

// Нужен только при первом входе.
const OnboardingWizard = dynamic(() => import("@/components/onboarding/OnboardingWizard").then((m) => m.OnboardingWizard));

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProfileProvider>
      <Shell>{children}</Shell>
      <ToastContainer />
    </ProfileProvider>
  );
}

const noUpdates = () => () => {};

function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, profile } = useProfile();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Первый урок доступен без входа, остальные разделы — только после него.
  const guestAllowed = pathname.startsWith("/lessons");
  const mustSignIn = status === "guest" && !guestAllowed;

  // Уроки гость видит сразу, ещё до проверки входа.
  const listFits = useSyncExternalStore(noUpdates, () => guestListFits(document.cookie, window.location.search), () => true);
  const firstPaint = status === "loading" && guestAllowed && listFits;

  useEffect(() => {
    if (mustSignIn) router.replace("/auth/login");
  }, [mustSignIn, router]);

  // Минуты занятий считаются, только пока раздел открыт на экране.
  useEffect(() => studyClock.restart(), [pathname]);
  useEffect(() => {
    const onVisibility = () => (document.hidden ? studyClock.pause() : studyClock.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if ((status === "loading" && !firstPaint) || mustSignIn) return <LoadingScreen />;

  return (
    <>
      {firstPaint && (
        <>
          <InlineScript html={FIRST_PAINT_SCRIPT} />
          <div className="first-paint-wait"><LoadingScreen /></div>
        </>
      )}
      <div className={`flex h-dvh bg-background overflow-hidden ${firstPaint ? "first-paint" : ""}`}>
        <a href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:flex focus:items-center focus:px-5 focus:rounded-xl focus:bg-foreground focus:text-background font-medium">
          К содержанию
        </a>
        {profile && !profile.onboarding_completed && <OnboardingWizard />}
        <Sidebar mobileOpen={drawerOpen} onMobileClose={() => setDrawerOpen(false)} />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <TopBar onMenuClick={() => setDrawerOpen(true)} />

          <main id="main" tabIndex={-1} className="outline-none flex-1 overflow-y-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6">
            {/* Чат занимает ровно экран, остальные страницы растут вместе с содержимым. */}
            <Page key={pathname} className={pathname === "/ai-tutor" ? "h-full" : ""}>{children}</Page>
          </main>
          <MobileNav />
        </div>
      </div>
    </>
  );
}

/** Страница всплывает при переходе. Список уроков из HTML уже на экране, поэтому не мигает повторно. */
function Page({ className, children }: { className: string; children: React.ReactNode }) {
  const { status } = useProfile();
  const [animated] = useState(status !== "loading");
  return <div className={`${animated ? "page-stagger" : ""} ${className}`}>{children}</div>;
}

function LoadingScreen() {
  return (
    <div className="flex h-dvh items-center justify-center bg-background">
      <div role="status" className="flex flex-col items-center gap-4">
        <Logo className="w-12 animate-pulse" />
        <p className="text-muted-foreground text-sm">Загрузка...</p>
      </div>
    </div>
  );
}
