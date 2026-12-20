"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { useOpenLiveChat } from "@/hooks/chat/use-open-live-chat";
import { useTranslation } from "@/hooks/use-translation";
import type { AboutData, Portfolio } from "@/lib/types";
import { getJson, shortName } from "@/lib/utils";
import { navItems } from "./header/nav-items";

export function Footer() {
  const pathname = usePathname();
  // The dashboard is a fixed-height shell without page scroll, so a footer can never be reached there.
  if (pathname?.startsWith("/dashboard")) return null;
  return <FooterContent />;
}

function FooterContent() {
  const { t } = useTranslation();
  const f = t.common.footer;
  const openLiveChat = useOpenLiveChat();
  const [interest, setInterest] = useState("residential");
  const { data: portfolios = [] } = useQuery<Portfolio[]>({
    queryKey: ["portfolios"],
    queryFn: () => getJson("/api/portfolios"),
    staleTime: 60 * 1000,
  });
  const { data: aboutData } = useQuery<AboutData>({
    queryKey: ["about"],
    queryFn: () => getJson("/api/about"),
    staleTime: 60 * 1000,
  });

  const email = aboutData?.about?.email ?? "port.taaf@gmail.com";
  const companies = (aboutData?.experiences ?? []).filter((e) => e.type !== "Pekerja Lepas");
  const behance = portfolios.find((p) => p.behanceUrl)?.behanceUrl;
  const interests = Object.entries(f.interests).map(([value, label]) => ({ value, label }));
  const columns = [
    { title: f.explore, links: navItems.map(({ href, key }) => ({ href, label: t.common.nav[key] })) },
    { title: f.projects, links: portfolios.slice(0, 6).map((p) => ({ href: `/portfolio/${p.id}`, label: p.title })) },
    { title: t.common.nav.experience, links: companies.slice(0, 6).map((e) => ({ href: `/experience/${e.id}`, label: shortName(e.company) })) },
  ];

  const startChat = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    openLiveChat(name, interests.find((i) => i.value === interest)?.label);
  };

  return (
    <footer className="bg-muted pb-28 pt-24">
      <div className="mx-auto grid w-full max-w-[1376px] gap-12 px-6 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1.5fr_300px]">
        {columns.map(({ title, links }) => (
          <nav key={title} data-reveal aria-label={title}>
            <h2 className="font-medium">{title}</h2>
            <ul className="mt-5 space-y-3.5 text-[15px] text-muted-foreground">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-foreground">{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div data-reveal>
          <form onSubmit={startChat}>
            <label className="block font-medium">
              {f.workWithMe}
              <input
                name="name"
                autoComplete="name"
                placeholder={f.namePlaceholder}
                className="mt-3 h-12 w-full border border-foreground/30 bg-transparent px-4 text-[15px] font-normal placeholder:text-muted-foreground focus-visible:border-brand focus-visible:outline-none"
              />
            </label>
            <p className="mb-3 mt-5 text-[15px] font-medium">{f.need}</p>
            <div role="group" aria-label={f.need}>
              <Combobox
                options={interests}
                value={interest}
                onChange={setInterest}
                placeholder={f.need}
                searchPlaceholder={t.common.nav.search}
                emptyText={f.empty}
                className="h-12 rounded-none border-foreground/30 bg-transparent px-4 text-[15px]"
              />
            </div>
            <button type="submit" className="mt-5 h-12 rounded-full bg-foreground/10 px-7 font-medium transition hover:bg-foreground/20">
              {t.common.messaging.liveChat}
            </button>
          </form>
          <h2 className="mt-9 font-medium">{f.findMe}</h2>
          <div className="mt-4 flex items-center gap-5 text-[15px] text-muted-foreground">
            <a href={`mailto:${email}`} aria-label="Email" className="hover:text-foreground"><Mail className="h-5 w-5" /></a>
            {behance && <a href={behance} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">Behance</a>}
          </div>
        </div>
      </div>
      <p className="mx-auto mt-20 w-full max-w-[1376px] px-6 text-sm text-muted-foreground">
        © {new Date().getFullYear()} Taufania Frinda. {f.rights}
      </p>
    </footer>
  );
}
