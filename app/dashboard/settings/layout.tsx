"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Image, KeyRound, Palette, Globe, History } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/use-translation";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useTranslation();

  const settingTabs = [
    { name: t.settings.tabs.profile, href: "/dashboard/settings/profile", icon: User },
    { name: t.settings.tabs.avatar, href: "/dashboard/settings/avatar", icon: Image },
    { name: t.settings.tabs.password, href: "/dashboard/settings/password", icon: KeyRound },
    { name: t.settings.tabs.theme, href: "/dashboard/settings/theme", icon: Palette },
    { name: t.settings.tabs.language, href: "/dashboard/settings/language", icon: Globe },
    { name: t.settings.tabs.history, href: "/dashboard/settings/history", icon: History },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 gap-4 max-w-6xl w-full mx-auto">
      {/* Settings Tab Navigation Header */}
      <div className="shrink-0 flex items-center gap-1.5 p-1.5 bg-card/60 backdrop-blur-md border rounded-2xl overflow-x-auto no-scrollbar">
        {settingTabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              <span>{tab.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto rounded-3xl border bg-card p-5 sm:p-8 shadow-sm">
        {children}
      </div>
    </div>
  );
}

