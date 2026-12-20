"use client";

import Link from "next/link";
import { navItems } from "./nav-items";
import { useTranslation } from "@/hooks/use-translation";

export function DesktopNav() {
  const { t } = useTranslation();
  const labelMap: Record<string, string> = {
    "/": t.common.nav.home,
    "/about": t.common.nav.about,
    "/experience": t.common.nav.experience,
    "/portfolio": t.common.nav.portfolio,
  };

  return (
    <nav className="hidden lg:block items-center">
      <ul className="flex items-center space-x-6 text-sm font-medium">
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="text-muted-foreground hover:text-foreground transition-colors">
              {labelMap[item.href] || item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
