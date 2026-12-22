"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ToastContainer } from "@/components/ui/Toast";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { ProfileProvider, useProfile } from "@/components/ProfileProvider";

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

  if (status === "loading" || mustSignIn) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <div role="status" className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center text-white font-bold text-xl animate-pulse">
            F
          </div>
          <p className="text-muted-foreground text-sm">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh bg-background overflow-hidden relative">
      <div className="app-aurora" aria-hidden>
        <span className="a1" /><span className="a2" /><span className="a3" />
      </div>
      {profile && !profile.onboarding_completed && <OnboardingWizard />}
      <Sidebar mobileOpen={drawerOpen} onMobileClose={() => setDrawerOpen(false)} />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0 relative z-10">
        <TopBar onMenuClick={() => setDrawerOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="h-full page-stagger"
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
