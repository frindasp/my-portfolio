"use client";

import Link from "next/link";
import { navItems } from "./nav-items";
import { useTranslation } from "@/hooks/use-translation";

export function DesktopNav() {
  const { t } = useTranslation();

  return (
    <nav className="hidden lg:block items-center">
      <ul className="flex items-center gap-8 text-[15px] font-medium xl:gap-14">
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="text-foreground/85 hover:text-foreground transition-colors">
              {t.common.nav[item.key]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
