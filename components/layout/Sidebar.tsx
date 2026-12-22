"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, LogIn, LogOut, User, X, Zap } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getLevelFromXP } from "@/lib/gamification";
import { NAV_GROUPS, isActivePath } from "@/lib/navigation";
import { count, DAYS } from "@/lib/plural";
import { useProfile } from "@/components/ProfileProvider";
import { useDueWords } from "@/hooks/useDueWords";

function NavContent({ onItemClick }: { onItemClick?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, status, email } = useProfile();
  const vocabDueCount = useDueWords();
  const levelInfo = profile ? getLevelFromXP(profile.xp) : null;
  const displayName = profile?.full_name || email.split("@")[0] || "Пользователь";
  const initials = displayName.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  return (
    <div className="flex flex-col h-full bg-sidebar">
      {/* Logo */}
      <div className="px-5 py-5 shrink-0">
        <Link href="/dashboard" onClick={onItemClick} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-primary-solid flex items-center justify-center text-white font-bold text-[15px]">
            F
          </div>
          <span className="text-[16px] font-bold tracking-tight text-foreground">Fluenta</span>
        </Link>
      </div>

      {/* User info */}
      {profile && levelInfo && (
        <div className="px-4 pb-4 shrink-0">
          <div className="rounded-xl p-3.5" style={{ background: "var(--lavender)" }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary-solid flex items-center justify-center text-white text-sm font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-foreground truncate leading-tight">{displayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] font-bold text-primary">{profile.cefr_level}</span>
                  <span className="text-[11px] text-muted-foreground">·</span>
                  <div className="flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-600 dark:text-orange-400" />
                    <span className="text-[11px] text-muted-foreground">{count(profile.streak, DAYS)}</span>
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="flex items-center gap-0.5">
                  <Zap className="w-3 h-3 text-primary" />
                  <span className="text-[12px] font-bold text-primary">{profile.xp.toLocaleString("ru-RU")}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">XP</p>
              </div>
            </div>
            <div className="mt-3">
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${levelInfo.progress}%` }} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                Уровень {levelInfo.level} · {(levelInfo.next - levelInfo.current).toLocaleString("ru-RU")} XP до следующего
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="Все разделы" className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-3 mb-1.5 text-[12px] font-semibold text-muted-foreground">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = isActivePath(pathname, item.href);
                const isDue = item.href === "/vocabulary" && vocabDueCount > 0;
                return (
                  <Link key={item.href} href={item.href} onClick={onItemClick}
                    aria-current={isActive ? "page" : undefined} className={`nav-item ${isActive ? "active" : ""}`}>
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-[13.5px]">{item.label}</span>
                    {isDue && (
                      <span className="badge-primary text-[10px] px-2 py-0.5" title="Слов на повторение">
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
      <div className="px-3 pb-5 pt-4 shrink-0 border-t border-border space-y-0.5">
        {status === "user" ? (
          <>
            <Link href="/profile" onClick={onItemClick}
              className={`nav-item ${isActivePath(pathname, "/profile") ? "active" : ""}`}>
              <User className="w-4 h-4" /><span className="text-[13.5px]">Профиль</span>
            </Link>
            <button onClick={handleLogout} className="nav-item w-full text-left text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
              <LogOut className="w-4 h-4" /><span className="text-[13.5px]">Выйти</span>
            </button>
          </>
        ) : (
          <Link href="/auth/login" onClick={onItemClick} className="nav-item">
            <LogIn className="w-4 h-4" /><span className="text-[13.5px]">Войти</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onMobileClose }: { mobileOpen: boolean; onMobileClose: () => void }) {
  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:block w-60 h-full shrink-0 border-r border-sidebar-border overflow-y-auto no-scrollbar relative z-10">
        <NavContent />
      </aside>

      {/* Mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            onClick={onMobileClose}
          />
        )}
        {mobileOpen && (
          <motion.div
            key="drawer"
            role="dialog" aria-modal="true" aria-label="Меню"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="md:hidden fixed inset-y-0 left-0 z-50 w-64 shadow-xl overflow-y-auto no-scrollbar"
          >
            <button onClick={onMobileClose} aria-label="Закрыть меню"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
            <NavContent onItemClick={onMobileClose} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
