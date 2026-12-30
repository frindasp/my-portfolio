"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  MessageSquare, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Zap,
  ShieldCheck,
  ChevronRight,
  History,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout, getCurrentUser, getUnreadConversationCounts } from "@/app/actions/messaging";
import { pusherClient } from "@/lib/pusher";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useMessagingStore } from "@/store/use-messaging-store";
import { useTranslation } from "@/hooks/use-translation";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t_dashboard } = useTranslation();
  const sidebarItems = [
    { name: t_dashboard.sidebar.overview, key: "overview", href: "/dashboard", icon: LayoutDashboard },
    { name: t_dashboard.sidebar.otp, key: "otp", href: "/dashboard/otp", icon: ShieldCheck, adminOnly: true },
    { name: t_dashboard.sidebar.chat, key: "chat", href: "/dashboard/chat", icon: MessageSquare },
    { name: t_dashboard.sidebar.settings, key: "settings", href: "/dashboard/settings/profile", icon: Settings },
  ];
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const { unreadCount, setUnreadCount, clearGuestChat } = useMessagingStore();

  useEffect(() => {
    const checkAuth = async () => {
      const user = await getCurrentUser();
      if (!user) {
        await logout();
        toast.error("Please login to access the dashboard");
        router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "")}`);
        return;
      }
      clearGuestChat(); // Signing in moved it to the account.
      setCurrentUser(user);
      setCheckingAuth(false);

      // Initial unread count
      const countMap = await getUnreadConversationCounts();
      const totalMessages = (Object.values(countMap || {}) as number[]).reduce((acc: number, val: number) => acc + (val > 0 ? val : 0), 0);
      setUnreadCount(totalMessages);
    };
    checkAuth();
  }, [router, pathname, clearGuestChat]);

  useEffect(() => {
    // The channel carries everyone's messages, so the server lets only an admin in.
    if (currentUser?.role?.name?.toUpperCase() !== "ADMIN") return;

    // Subscribe to admin notifications to catch new messages while on other pages
    const channel = pusherClient.subscribe("private-admin-notifications");
    channel.bind("conversation-updated", (data: any) => {
       // Re-fetch count for accuracy
       getUnreadConversationCounts().then(map => {
         const total = (Object.values(map || {}) as number[]).reduce((acc: number, val: number) => acc + (val > 0 ? val : 0), 0);
         setUnreadCount(total);
       });
    });

    return () => { pusherClient.unsubscribe("private-admin-notifications"); }
  }, [currentUser]);

  // Global Browser Tab Notification
  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) Portfolio OS`;
    } else {
      document.title = `Portfolio OS`;
    }
  }, [unreadCount]);

  // Prevent outer body scroll when dashboard is mounted
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      const currentPath = pathname || "/dashboard";
      router.push(`/login?callbackUrl=${encodeURIComponent(currentPath)}`);
    } catch (error) {
      toast.error("Failed to logout");
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex h-[calc(100dvh-73px-3rem)] w-full max-w-full items-center justify-center overflow-hidden bg-background">
        <div className="flex flex-col items-center gap-4">
          <Zap className="h-10 w-10 animate-pulse text-primary" />
          <p className="text-sm font-medium animate-pulse text-muted-foreground tracking-widest uppercase">{t_dashboard.initializing}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[calc(100dvh-73px-3rem)] min-h-0 w-full min-w-0 overflow-hidden rounded-2xl border bg-muted/30">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex h-full min-h-0 w-72 flex-col overflow-hidden border-r bg-card shadow-sm">
        <div className="p-8">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center group-hover:rotate-12 transition-transform">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">Portfolio OS</span>
          </Link>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-4 pb-4">
          {sidebarItems
            .filter(item => !item.adminOnly || (currentUser?.Role as any)?.name === "Admin")
            .map((item) => {
              const isActive = pathname === item.href || (item.key === "settings" && (pathname?.startsWith("/dashboard/settings") ?? false));
              return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive ? "" : "group-hover:scale-110 transition-transform")} />
                <span className="flex-1">{item.name}</span>
                {item.key === "chat" && unreadCount > 0 && (
                  <span className="h-5 min-w-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white shadow-lg animate-pulse border-2 border-white/20">
                    {unreadCount}
                  </span>
                )}
                {isActive && <ChevronRight className="ml-2 h-4 w-4 opacity-50" />}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto shrink-0 border-t p-4">
          <div className="bg-muted/50 rounded-2xl p-4 mb-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold overflow-hidden border">
              {currentUser?.UserImage?.imageUrl ? (
                <img
                  src={currentUser.UserImage.imageUrl}
                  alt={currentUser.name || "Avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                currentUser?.name?.charAt(0).toUpperCase() || "U"
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{currentUser?.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{currentUser?.email}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            onClick={handleLogout}
            className="w-full justify-start gap-3 rounded-xl text-red-500 hover:bg-red-500/10 hover:text-red-500"
          >
            <LogOut className="h-5 w-5" />
            {t_dashboard.sidebar.logout}
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-card border-r shadow-2xl transition-transform duration-300 md:hidden",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between border-b">
          <div className="flex items-center gap-3">
             <Button 
               variant="ghost" 
               size="sm"
               onClick={handleLogout}
               className="h-10 px-3 rounded-xl text-red-500 hover:bg-red-500/10 hover:text-red-500 text-xs font-bold"
             >
               <LogOut className="h-4 w-4 mr-2" />
               {t_dashboard.sidebar.logout}
             </Button>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="rounded-xl">
            <X className="h-6 w-6" />
          </Button>
        </div>
        <nav className="p-4 space-y-2">
          {sidebarItems
            .filter(item => !item.adminOnly || (currentUser?.Role as any)?.name === "Admin")
            .map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsSidebarOpen(false)}
              className={cn(
                "flex items-center gap-4 px-4 py-4 rounded-2xl text-base font-medium",
                (pathname === item.href || (item.key === "settings" && (pathname?.startsWith("/dashboard/settings") ?? false))) ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="flex-1">{item.name}</span>
              {item.key === "chat" && unreadCount > 0 && (
                <span className="h-6 w-6 flex items-center justify-center rounded-full bg-red-500 text-[10px] font-black text-white shadow-lg">
                  {unreadCount}
                </span>
              )}
            </Link>
          ))}
          <Button 
            variant="ghost" 
            onClick={handleLogout}
            className="w-full justify-start gap-4 px-4 py-4 rounded-2xl text-red-500"
          >
            <LogOut className="h-5 w-5" />
            {t_dashboard.sidebar.logout}
          </Button>
        </nav>
      </div>

      {/* Main Content Area */}
      <main className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header Bar (Mobile only) */}
        <header className="md:hidden flex items-center justify-between px-4 h-16 bg-card/80 backdrop-blur-md border-b sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center shrink-0">
               <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold truncate tracking-tight">Portfolio OS</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/chat" className="hidden sm:block">
              <Button size="sm" className="h-9 px-4 rounded-xl text-xs font-bold shadow-lg shadow-primary/20">
                Chat
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)} className="rounded-xl hover:bg-muted">
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <section className="min-h-0 flex-1 p-3 sm:p-4 md:p-6 flex flex-col overflow-hidden">
          {pathname === "/dashboard/chat" || (pathname?.startsWith("/dashboard/settings") ?? false) ? (
            <div className="w-full h-full min-h-0 flex flex-col overflow-hidden">
              {children}
            </div>
          ) : (
            <div className="w-full flex-1 min-h-0 overflow-y-auto rounded-3xl border bg-card p-4 sm:p-6 md:p-8 shadow-sm">
              {children}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
