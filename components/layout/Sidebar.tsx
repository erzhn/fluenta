"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogIn, LogOut, User, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { NAV_GROUPS, isActivePath } from "@/lib/navigation";
import { useProfile } from "@/components/ProfileProvider";
import { Logo } from "@/components/Logo";
import { useDialog } from "@/hooks/useDialog";
import { useDueWords } from "@/hooks/useDueWords";

function NavContent({ onItemClick }: { onItemClick?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useProfile();
  const vocabDueCount = useDueWords() ?? 0;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  return (
    <div className="flex flex-col h-full bg-sidebar">
      {/* Logo */}
      <div className="px-6 py-5 shrink-0">
        <Link href="/dashboard" onClick={onItemClick} className="flex items-center gap-2.5">
          <Logo className="w-7" />
          <span className="text-xl font-bold tracking-[-0.035em]">Fluenta</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Все разделы" className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 mb-1 text-[13px] text-muted-foreground">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = isActivePath(pathname, item.href);
                const isDue = item.href === "/vocabulary" && vocabDueCount > 0;
                return (
                  <Link key={item.href} href={item.href} onClick={onItemClick}
                    aria-current={isActive ? "page" : undefined} className={`nav-item ${isActive ? "active" : ""}`}>
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {isDue && (
                      <span className="text-[13px] font-medium text-[#1C1633] bg-marker rounded px-1.5" title="Слов на повторение">
                        {vocabDueCount > 99 ? "99+" : vocabDueCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="mx-3 pb-4 pt-3 shrink-0 border-t border-border space-y-0.5">
        {status === "user" ? (
          <>
            <Link href="/profile" onClick={onItemClick}
              className={`nav-item ${isActivePath(pathname, "/profile") ? "active" : ""}`}>
              <User className="w-4 h-4" /><span>Профиль</span>
            </Link>
            <button onClick={handleLogout} className="nav-item w-full text-left">
              <LogOut className="w-4 h-4" /><span>Выйти</span>
            </button>
          </>
        ) : (
          <Link href="/auth/login" onClick={onItemClick} className="nav-item">
            <LogIn className="w-4 h-4" /><span>Войти</span>
          </Link>
        )}
      </div>
    </div>
  );
}

function Drawer({ onClose }: { onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return (
    <motion.div
      ref={ref}
      role="dialog" aria-modal="true" aria-label="Меню"
      initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="md:hidden fixed inset-y-0 left-0 z-50 w-72"
    >
      <button onClick={onClose} aria-label="Закрыть меню"
        className="absolute top-3 right-3 z-10 w-11 h-11 rounded-full bg-secondary flex items-center justify-center">
        <X className="w-4 h-4 text-muted-foreground" />
      </button>
      <NavContent onItemClick={onClose} />
    </motion.div>
  );
}

export function Sidebar({ mobileOpen, onMobileClose }: { mobileOpen: boolean; onMobileClose: () => void }) {
  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:block w-[260px] h-full shrink-0">
        <NavContent />
      </aside>

      {/* Mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-50 bg-black/40"
            onClick={onMobileClose}
          />
        )}
        {mobileOpen && <Drawer key="drawer" onClose={onMobileClose} />}
      </AnimatePresence>
    </>
  );
}
