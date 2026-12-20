"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getCurrentUser } from "@/app/actions/auth";
import { DesktopAuthLink } from "./auth-link";
import { DesktopNav } from "./desktop-nav";
import { MobileMenu } from "./mobile-menu";
import { AlgoliaSearch } from "@/components/search/search-bar";

export function HeaderIndex() {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-[60] border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-full max-w-[1376px] items-center justify-between gap-6 px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-medium">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#5a35f0] to-[#a99dff] text-base text-white">
            T
          </span>
          Taufania
        </Link>
        <DesktopNav />
        <MobileMenu user={user} />
        <div className="hidden items-center justify-end gap-5 text-[15px] font-medium lg:flex">
          <AlgoliaSearch />
          <DesktopAuthLink user={user} />
        </div>
      </div>
    </header>
  );
}
