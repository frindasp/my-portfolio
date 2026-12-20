"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { LayoutDashboard, LogIn, LogOut, Menu } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navItems } from "./nav-items";
import { AlgoliaSearch } from "@/components/search/search-bar";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

type Props = { user: any };

export function MobileMenu({ user }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      try {
        await logout();
        toast.success(t.common.auth.loggedOut);
        setIsOpen(false);
        router.push("/login");
      } catch {
        toast.error(t.common.auth.logoutFailed);
      }
    });
  };

  return (
    <div className="flex items-center gap-4 lg:hidden">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Menu" className="rounded-full">
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        {/* Starts below the 73px header, which stays on top; the bottom padding clears the action dock. */}
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="top-[73px] flex h-auto w-[85vw] flex-col gap-8 overflow-y-auto bg-[radial-gradient(120%_360px_at_50%_0,hsl(var(--brand)/.2),transparent)] px-4 pb-28 pt-5">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="px-2">
            <AlgoliaSearch />
          </div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-2xl px-4 py-3 text-xl font-medium transition-colors",
                    active ? "bg-brand/15 text-brand-text" : "text-foreground/85 hover:bg-foreground/5"
                  )}
                  onClick={() => setIsOpen(false)}>
                  {t.common.nav[item.key]}
                </Link>
              );
            })}
          </nav>
          <div className="flex flex-col gap-2 border-t pt-6">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 font-medium text-brand-foreground transition hover:brightness-110"
              onClick={() => setIsOpen(false)}>
              {user ? <LayoutDashboard className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
              {user ? t.common.nav.dashboard : t.common.nav.signIn}
            </Link>
            {user && (
              <Button
                variant="ghost"
                onClick={handleLogout}
                disabled={isPending}
                className="h-12 rounded-full text-base text-red-500 hover:bg-red-500/10 hover:text-red-500">
                <LogOut className="h-5 w-5" />
                {isPending ? t.common.nav.loggingOut : t.common.nav.logout}
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
