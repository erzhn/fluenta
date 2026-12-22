"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { pageTitle } from "@/lib/navigation";

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();

  return (
    <header className="h-14 shrink-0 flex items-center px-4 gap-3 bg-background/80 backdrop-blur-md border-b border-border sticky top-0 z-30">
      <button
        onClick={onMenuClick}
        aria-label="Открыть меню"
        className="md:hidden w-10 h-10 -ml-2 flex items-center justify-center rounded-lg hover:bg-secondary transition-colors text-muted-foreground"
      >
        <Menu className="w-5 h-5" />
      </button>
      <p className="flex-1 text-[16px] font-bold tracking-tight text-foreground">{pageTitle(pathname)}</p>
    </header>
  );
}
