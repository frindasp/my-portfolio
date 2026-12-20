"use client";

import Link from "next/link";
import { User, LogOut, Settings, Moon, Sun, Languages, Globe } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/app/actions/auth";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useTranslation } from "@/hooks/use-translation";

type Props = { user: any };

export function DesktopAuthLink({ user }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t.common.auth.loggedOut);
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/dashboard")}`);
      router.refresh();
    } catch (error) {
      toast.error(t.common.auth.logoutFailed);
    }
  };

  if (user) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 px-4 py-2 rounded-full border bg-card hover:bg-muted transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/20">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary overflow-hidden">
              {user.UserImage?.imageUrl ? (
                <img src={user.UserImage.imageUrl} alt={user.name || "Avatar"} className="h-full w-full object-cover" />
              ) : (
                <User className="h-3 w-3" />
              )}
            </div>
            {user.name}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2 shadow-xl border-primary/10">
          <DropdownMenuLabel className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">{t.common.nav.account}</DropdownMenuLabel>
          <Link href="/dashboard/profile">
            <DropdownMenuItem className="rounded-xl cursor-pointer gap-2 py-2.5">
              <User className="h-4 w-4 text-primary" />
              <span>{t.common.nav.profile}</span>
            </DropdownMenuItem>
          </Link>
          
          <DropdownMenuSeparator className="bg-primary/5" />
          
          <DropdownMenuLabel className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">{t.common.nav.preferences}</DropdownMenuLabel>
          <Link href="/dashboard/settings">
            <DropdownMenuItem className="rounded-xl cursor-pointer gap-2 py-2.5">
              <Settings className="h-4 w-4 text-primary" />
              <span>{t.common.nav.settings}</span>
            </DropdownMenuItem>
          </Link>

          <DropdownMenuSeparator className="bg-primary/5" />
          
          <DropdownMenuItem 
            onClick={handleLogout}
            className="rounded-xl cursor-pointer gap-2 py-2.5 text-red-500 focus:text-red-500 focus:bg-red-500/5"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.common.nav.logout}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <>
      <Link href="/login" className="whitespace-nowrap hover:text-brand-text">{t.common.nav.login}</Link>
      <Link href="/portfolio" className="whitespace-nowrap rounded-full bg-foreground/10 px-5 py-2.5 transition hover:bg-foreground/20">
        {t.common.nav.viewPortfolio}
      </Link>
    </>
  );
}

