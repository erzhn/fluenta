"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, BookOpen, ChartNoAxesColumn, House, MessageSquare } from "lucide-react";
import { isActivePath } from "@/lib/navigation";

const TABS = [
  { href: "/dashboard",  icon: House,             label: "Главная"  },
  { href: "/ai-tutor",   icon: MessageSquare,     label: "AI"       },
  { href: "/lessons",    icon: BookOpen,          label: "Уроки"    },
  { href: "/vocabulary", icon: Bookmark,          label: "Словарь"  },
  { href: "/progress",   icon: ChartNoAxesColumn, label: "Прогресс" },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Основные разделы"
      className="mobile-nav pb-safe md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border">
      <div className="flex h-16">
        {TABS.map((tab) => {
          const isActive = isActivePath(pathname, tab.href);
          return (
            <Link key={tab.href} href={tab.href} aria-current={isActive ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}>
              <tab.icon className="w-5 h-5" />
              <span className="text-[13px]">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
