"use client";

import { usePathname } from "next/navigation";
import { Flame, Menu } from "lucide-react";
import { useProfile } from "@/components/ProfileProvider";
import { pageTitle } from "@/lib/navigation";
import { count, DAYS } from "@/lib/plural";

/** Шапка только для телефона: на компьютере её заменяет боковое меню. */
export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const { profile } = useProfile();

  return (
    <header className="md:hidden h-14 shrink-0 flex items-center pl-5 pr-2 gap-2 bg-background">
      <p className="flex-1 text-xl font-semibold tracking-tight">{pageTitle(pathname)}</p>
      {profile && profile.streak > 0 && (
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Flame className="w-4 h-4 text-primary" /> {count(profile.streak, DAYS)}
        </span>
      )}
      <button onClick={onMenuClick} aria-label="Открыть меню" className="flex items-center justify-center rounded-xl">
        <Menu className="w-6 h-6" />
      </button>
    </header>
  );
}
