import Link from "next/link";
import { AlgoliaSearch } from "@/components/search/search-bar";
import { DesktopAuthLink } from "./auth-link";
import { MobileMenu } from "./mobile-menu";
import { navItems } from "./nav-items";

type Props = { user: any };

export function HomeHeader({ user }: Props) {
  return (
    <header className="dark sticky top-0 z-[60] bg-[#0b0b0d]/90 font-[family-name:var(--font-outfit)] text-white backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1588px] items-center justify-between px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-medium">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#5a35f0] to-[#a99dff] text-base">
            T
          </span>
          Taufania
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-16 text-[15px] font-medium">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white/85 transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <MobileMenu user={user} />
        <div className="hidden items-center justify-end gap-6 text-[15px] font-medium lg:flex">
          {user ? (
            <DesktopAuthLink user={user} />
          ) : (
            <>
              <Link href="/login" className="hover:text-[#a99dff]">Log in</Link>
              <Link href="/portfolio" className="rounded-full bg-white/15 px-5 py-2.5 hover:bg-white/25">
                View Portfolio
              </Link>
            </>
          )}
        </div>
      </div>
      {/* Keeps Ctrl+K search working here; its dialog renders in a portal. */}
      <div className="hidden">
        <AlgoliaSearch />
      </div>
    </header>
  );
}
