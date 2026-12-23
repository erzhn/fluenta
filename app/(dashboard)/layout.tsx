"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ToastContainer } from "@/components/ui/Toast";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { Logo } from "@/components/Logo";
import { ProfileProvider, useProfile } from "@/components/ProfileProvider";
import { studyClock } from "@/lib/study-time";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProfileProvider>
      <Shell>{children}</Shell>
      <ToastContainer />
    </ProfileProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, profile } = useProfile();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Первый урок доступен без входа, остальные разделы — только после него.
  const guestAllowed = pathname.startsWith("/lessons");
  const mustSignIn = status === "guest" && !guestAllowed;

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

  if (status === "loading" || mustSignIn) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <div role="status" className="flex flex-col items-center gap-4">
          <Logo className="w-12 animate-pulse" />
          <p className="text-muted-foreground text-sm">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh bg-background overflow-hidden">
      <a href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:flex focus:items-center focus:px-5 focus:rounded-xl focus:bg-foreground focus:text-background font-medium">
        К содержанию
      </a>
      {profile && !profile.onboarding_completed && <OnboardingWizard />}
      <Sidebar mobileOpen={drawerOpen} onMobileClose={() => setDrawerOpen(false)} />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar onMenuClick={() => setDrawerOpen(true)} />

        <main id="main" tabIndex={-1} className="outline-none flex-1 overflow-y-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              // Чат занимает ровно экран, остальные страницы растут вместе с содержимым.
              className={`page-stagger ${pathname === "/ai-tutor" ? "h-full" : ""}`}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
