"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Brain, BookOpen, Layers, TrendingUp } from "lucide-react";
import { isActivePath } from "@/lib/navigation";

const TABS = [
  { href: "/dashboard",  icon: LayoutDashboard, label: "Главная"  },
  { href: "/ai-tutor",   icon: Brain,           label: "AI"       },
  { href: "/lessons",    icon: BookOpen,        label: "Уроки"    },
  { href: "/vocabulary", icon: Layers,          label: "Словарь"  },
  { href: "/progress",   icon: TrendingUp,      label: "Прогресс" },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Основные разделы"
      className="mobile-nav pb-safe md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-xl border-t border-border">
      <div className="flex h-16">
        {TABS.map((tab) => {
          const isActive = isActivePath(pathname, tab.href);
          return (
            <Link key={tab.href} href={tab.href} aria-current={isActive ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-1 relative min-h-[56px] transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}>
              {isActive && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 rounded-full bg-primary" />}
              <tab.icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="text-[11px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
