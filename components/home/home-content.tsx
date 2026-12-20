"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Mail, MousePointer2, Sparkle } from "lucide-react";
import type { AboutData, Portfolio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { navItems } from "@/components/layout/header/nav-items";
import { FloorPlan, RoomScene } from "./room-scene";

const wrap = "mx-auto w-full max-w-[1376px] px-6";
const primaryBtn =
  "inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#9184fa] to-[#6f5ee6] font-medium text-white shadow-[0_6px_28px_rgba(111,94,230,.45)] transition hover:brightness-110";
const ghostBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white/10 font-medium text-white transition hover:bg-white/20";
const textLink = "inline-flex items-center gap-1.5 font-medium text-white transition hover:text-[#a99dff]";
const h2 = "text-[32px] font-medium leading-[1.2] tracking-tight md:text-[44px]";
const muted = "text-[#a5a3af]";

const tools = ["SketchUp", "V-Ray", "Enscape", "D5 Render", "AutoCAD", "Photoshop"];

const workflow = ["Full workflow", "Explore concepts", "Visualize", "Document & build"];

const interests = ["Residential interior", "Workplace interior", "3D visualization", "Job opportunity"];

const swatches = [
  "#c8a27c", "#8d6a4c", "#e6ddd0", "#5c6656", "#b5653f", "#d8d4cd",
  "#3d3f45", "#a9b3ad", "#7d4434", "#cbb994", "#68737d", "#efe9df",
];

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json();
}

/** "Ministry Long Name (ABC)" -> "ABC" */
const shortName = (company: string) => company.match(/\(([^)]+)\)/)?.[1] ?? company;

function Cover({ portfolio, index }: { portfolio?: Portfolio; index: number }) {
  const url = portfolio?.images.find((img) => img.isLogo)?.url ?? portfolio?.images[0]?.url;
  if (!url) return <RoomScene variant={index} />;
  return <img src={url} alt="" className="h-full w-full object-cover" />;
}

function Monogram({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center bg-gradient-to-br from-[#5a35f0] via-[#8b7cf6] to-[#8fd0ff] font-semibold text-white",
        className,
      )}>
      T
    </span>
  );
}

export function HomeContent() {
  const { data: portfolios = [], isLoading, isError } = useQuery<Portfolio[]>({
    queryKey: ["portfolios"],
    queryFn: () => getJson("/api/portfolios"),
    staleTime: 60 * 1000,
  });
  const { data: aboutData } = useQuery<AboutData>({
    queryKey: ["about"],
    queryFn: () => getJson("/api/about"),
    staleTime: 60 * 1000,
  });

  const experiences = aboutData?.experiences ?? [];
  const location = aboutData?.about?.location ?? "Indonesia";
  const email = aboutData?.about?.email ?? "port.taaf@gmail.com";
  const current = experiences.find((e) => !e.endDate);
  const companies = experiences.filter((e) => e.type !== "Pekerja Lepas");

  return (
    <div data-full-bleed className="dark overflow-x-clip bg-[#09090b] font-[family-name:var(--font-outfit)] text-white">
      <Hero
        current={current && shortName(current.company)}
        location={location}
        cover={portfolios[0]}
        projectCount={portfolios.length}
        roleCount={experiences.length}
        companies={companies.map((e) => shortName(e.company))}
      />
      <Workflow portfolios={portfolios} />
      <Profile location={location} />
      <Process email={email} cover={portfolios[1]} />
      <Projects portfolios={portfolios} isLoading={isLoading} isError={isError} />

      <section className={cn(wrap, "py-32 text-center md:py-52")}>
        <p className="text-2xl font-light leading-[1.5] md:text-[36px]">
          Rooms are lived in. Drawings aren&apos;t.
          <span className="block text-[#85838f]">What we design should feel right on both.</span>
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-8 text-base">
          <Link href="/about" className={cn(textLink, "text-[#b3a8ff]")}>My story <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/experience" className={textLink}>Where I&apos;ve worked <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="bg-[radial-gradient(45%_55%_at_35%_105%,rgba(190,140,200,.65),transparent),radial-gradient(45%_60%_at_72%_105%,rgba(70,90,190,.75),transparent),radial-gradient(60%_95%_at_50%_105%,#4a27a8,transparent)] bg-no-repeat px-6 pb-32 pt-24 text-center">
        <Monogram className="h-[84px] w-[84px] rotate-[20deg] rounded-[20px] text-[44px] shadow-[0_0_60px_rgba(110,90,255,.7)]" />
        <h2 className="mt-8 text-[44px] font-medium leading-[1.14] tracking-tight md:text-[72px]">
          Pick your<br />starting point.
        </h2>
        <p className="mx-auto mt-6 max-w-[640px] text-lg leading-relaxed text-white/70 md:text-xl">
          Browse the finished projects, or tell me about the space you want to change.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4 text-lg">
          <Link href="/portfolio" className={cn(primaryBtn, "h-16 px-9")}>View Portfolio</Link>
          <a href={`mailto:${email}`} className={cn(ghostBtn, "h-16 px-9")}>Email Me</a>
        </div>
      </section>

      <Footer portfolios={portfolios} companies={companies} email={email} />
    </div>
  );
}

function Hero({
  current,
  location,
  cover,
  projectCount,
  roleCount,
  companies,
}: {
  current?: string;
  location: string;
  cover?: Portfolio;
  projectCount: number;
  roleCount: number;
  companies: string[];
}) {
  const stats = [
    [projectCount || "–", "Published projects"],
    [roleCount || "–", "Professional roles"],
    ["64", "Room units inspected"],
  ];

  return (
    <section className="bg-[radial-gradient(65%_420px_at_50%_0,#211d3d,transparent)] pb-24 pt-28">
      <div className={cn(wrap, "text-center")}>
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm text-white/80">
          <Sparkle className="h-3 w-3 fill-current" />
          {current ? `Now at ${current}` : "Interior Designer"} ·
          <Link href="/experience" className="inline-flex items-center gap-1 text-[#a99dff] hover:text-white">
            See experience <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>
        <h1 className="mt-7 bg-gradient-to-b from-white to-[#c9c7d6] bg-clip-text pb-2 text-[44px] font-medium leading-[1.1] tracking-tight text-transparent md:text-[72px]">
          Your Space. Reimagined.
        </h1>
        <p className={cn(muted, "mx-auto mt-4 max-w-[680px] text-lg leading-relaxed md:text-xl")}>
          Interior design and 3D visualization by Taufania Frinda — from site measurement to final render.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3.5">
          <Link href="/portfolio" className={cn(primaryBtn, "h-[50px] px-7")}>View Portfolio</Link>
          <Link href="/about" className={cn(ghostBtn, "h-[50px] px-7")}>About Me <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <p className="mt-5 text-sm text-[#8d8b97]">{location} · Interior design · Architecture</p>
      </div>

      <div className={cn(wrap, "mt-16")}>
        <div className="relative aspect-video overflow-hidden rounded-2xl shadow-[0_0_120px_rgba(80,65,190,.28)]">
          <div className="absolute inset-0 motion-safe:animate-[home-drift_18s_ease-in-out_infinite_alternate]">
            <Cover portfolio={cover} index={0} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-white via-white/40 to-transparent motion-safe:animate-[home-reveal_3s_ease-out_.4s_forwards] motion-reduce:hidden" />
        </div>

        <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm font-medium text-white/80">
          <li className="font-normal text-[#85838f]">Works with</li>
          {tools.map((tool) => <li key={tool}>{tool}</li>)}
        </ul>

        <div className="mt-14 flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <dl className="flex gap-10 md:gap-14">
            {stats.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-[13px] text-[#85838f]">{label}</dt>
                <dd className="text-[28px] font-medium leading-none">{value}</dd>
              </div>
            ))}
          </dl>
          {companies.length > 0 && (
            <div className="max-w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] lg:w-[680px]">
              <div className="flex w-max motion-safe:animate-[home-marquee_28s_linear_infinite]">
                {[0, 1].map((copy) => (
                  <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 gap-12 pr-12 text-lg font-semibold text-white/60">
                    {companies.map((name) => <li key={name} className="whitespace-nowrap">{name}</li>)}
                  </ul>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Workflow({ portfolios }: { portfolios: Portfolio[] }) {
  const [tab, setTab] = useState(0);
  const card = (step: number) =>
    cn(
      "overflow-hidden rounded-[20px] border border-white/[.07] transition-opacity duration-300",
      tab !== 0 && tab !== step && "opacity-35",
    );

  return (
    <section className={cn(wrap, "py-24")}>
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <div>
          <h2 className={h2}>Start with a space. Build from there.</h2>
          <p className={cn(muted, "mt-3 max-w-[540px] text-lg leading-snug")}>
            Concept, visualization and drawings, handled by one designer and connected at every step.
          </p>
        </div>
        <div role="group" aria-label="Highlight a step" className="no-scrollbar flex gap-6 overflow-x-auto text-[15px]">
          {workflow.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
              className={cn(
                "whitespace-nowrap border-b-2 pb-3 transition-colors",
                tab === i ? "border-[#a99dff] text-white" : "border-transparent text-[#85838f] hover:text-white",
              )}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid gap-4 md:grid-cols-2">
        <article className={cn(card(1), "grid gap-8 bg-[radial-gradient(80%_120%_at_85%_0,#2b2750,#131219_75%)] p-7 md:col-span-2 lg:grid-cols-2")}>
          <div className="flex flex-col items-start justify-center">
            <p className="text-sm text-[#a99dff]">Space planning · Interior design</p>
            <h3 className="mt-2 text-[28px] font-medium">Concept Design</h3>
            <p className={cn(muted, "mt-2 max-w-[540px] leading-relaxed")}>
              Measure the existing space, test layouts and settle the mood — before anything gets built.
            </p>
            <Link href="/portfolio" className={cn(textLink, "mt-5")}>Explore projects <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div aria-hidden="true" className="flex h-[230px] gap-3 overflow-hidden rounded-xl bg-[#17181c] p-4 shadow-2xl">
            <div className="hidden w-[30%] flex-col gap-2 text-[11px] leading-snug text-white/60 sm:flex">
              <span className="text-white/90">Design brief</span>
              <span className="rounded-lg bg-white/[.07] p-2.5">A warm living room with more daylight and hidden storage.</span>
              <span className="p-1">Layout options</span>
              <span className="h-1.5 w-11/12 rounded bg-white/10" />
              <span className="h-1.5 w-4/5 rounded bg-white/10" />
              <span className="h-1.5 w-2/3 rounded bg-white/10" />
            </div>
            <div className="flex w-14 shrink-0 flex-col gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="min-h-0 flex-1 overflow-hidden rounded-md"><Cover portfolio={portfolios[i]} index={i} /></div>
              ))}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden rounded-lg"><Cover portfolio={portfolios[2]} index={2} /></div>
          </div>
        </article>

        <SmallCard
          className={card(2)}
          eyebrow="SketchUp · V-Ray · Enscape"
          title="3D Visualization"
          text="Realistic renders that show light, material and scale before work starts."
          href="/portfolio"
          cta="See renders">
          <div className="absolute inset-4 overflow-hidden rounded-lg opacity-50 grayscale"><RoomScene variant={3} /></div>
          <div className="absolute inset-4 [clip-path:circle(44px_at_50%_50%)]"><RoomScene variant={3} /></div>
          <span className="absolute left-1/2 top-1/2 h-[90px] w-[90px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80" />
        </SmallCard>
        <SmallCard
          className={card(3)}
          eyebrow="AutoCAD"
          title="Technical Drawing"
          text="Measured plans and construction drawings a contractor can build from."
          href="/experience"
          cta="View experience">
          <FloorPlan className="absolute inset-0 h-full w-full p-5 text-[#a99dff]" />
        </SmallCard>

        <article className={cn(card(3), "flex flex-wrap items-center gap-x-5 gap-y-3 bg-[#131316] px-7 py-6 md:col-span-2")}>
          <span aria-hidden="true" className="grid grid-cols-3 gap-1">
            {swatches.slice(0, 9).map((color) => <i key={color} className="h-3 w-3 rounded-[3px]" style={{ background: color }} />)}
          </span>
          <h3 className="font-medium">Site Supervision</h3>
          <p className="min-w-[200px] flex-1 text-[15px] text-[#85838f]">Weekly progress, quality control and cost calculation on site.</p>
          <Link href="/experience" className={cn(textLink, "text-[15px]")}>Explore site work <ArrowRight className="h-4 w-4" /></Link>
        </article>
      </div>
    </section>
  );
}

function SmallCard({
  className,
  eyebrow,
  title,
  text,
  href,
  cta,
  children,
}: {
  className: string;
  eyebrow: string;
  title: string;
  text: string;
  href: string;
  cta: string;
  children: ReactNode;
}) {
  return (
    <article className={cn(className, "flex min-h-[215px] flex-col gap-6 bg-[#131218] p-6 sm:flex-row")}>
      <div className="flex flex-1 flex-col items-start">
        <p className="text-sm text-[#85838f]">{eyebrow}</p>
        <h3 className="mt-1.5 text-2xl font-medium">{title}</h3>
        <p className={cn(muted, "mt-2 text-[15px] leading-relaxed")}>{text}</p>
        <Link href={href} className={cn(textLink, "mt-auto pt-4 text-[15px]")}>{cta} <ArrowRight className="h-4 w-4" /></Link>
      </div>
      <div aria-hidden="true" className="relative h-[167px] shrink-0 overflow-hidden rounded-xl bg-[#0b0b0e] sm:w-[42%]">{children}</div>
    </article>
  );
}

function Profile({ location }: { location: string }) {
  const rows = [
    ["Residential", "Concept", "3D", "Drawings", "Site"],
    ["Workplace", "Concept", "3D", "—", "Site"],
  ];

  return (
    <section className={cn(wrap, "grid items-center gap-14 py-24 lg:grid-cols-2 lg:gap-[90px]")}>
      <div className="relative flex min-h-[393px] flex-col overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-[#44414f] via-[#25232f] to-[#5b5577] p-8 shadow-2xl md:p-11">
        <span aria-hidden="true" className="absolute -top-[30%] left-[58%] h-[160%] w-[90%] rounded-[50%] border-l-2 border-[#a99dff]/60 bg-[#8b7cf6]/15 shadow-[inset_30px_0_60px_rgba(150,135,255,.35)]" />
        <span aria-hidden="true" className="absolute -top-[25%] left-[70%] h-[150%] w-[52%] rotate-[32deg] rounded-[50%] border-l-2 border-[#a99dff]/60 shadow-[inset_24px_0_50px_rgba(150,135,255,.35)]" />
        <div className="relative flex items-center justify-between text-sm">
          <span className="flex items-center gap-2.5 text-base font-medium"><Monogram className="h-6 w-6 rounded-full text-xs" /> Taufania</span>
          <span className="text-white/80">Open to new projects</span>
        </div>
        <div className="relative my-auto py-8">
          <h3 className="text-[32px] font-medium leading-tight">Taufania Frinda</h3>
          <p className="mt-2 max-w-[340px] leading-relaxed text-white/75">
            Architecture graduate working as an Interior Designer. {location}.
          </p>
        </div>
        <ul className="relative flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-sm text-white/85">
          <li>Concept</li><li>3D Modeling</li><li>Drawings</li><li>Supervision</li>
        </ul>
      </div>

      <div className="max-w-[560px]">
        <h2 className={h2}>One designer across concept and construction.</h2>
        <p className={cn(muted, "mt-4")}>The same eye follows your project from first sketch to site.</p>
        <table className="mt-6 w-full text-left text-[15px]">
          <caption className="sr-only">Services by project type</caption>
          <tbody>
            {rows.map(([name, ...cells]) => (
              <tr key={name} className="border-b border-white/[.07]">
                <th scope="row" className="py-6 pr-3 font-medium">{name}</th>
                {cells.map((cell, i) => <td key={i} className="pr-3 text-[#a5a3af]">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-6 flex items-start justify-between gap-6 text-[15px]">
          <p className="max-w-[330px] text-[#85838f]">Open to Interior Designer and Junior Architect opportunities.</p>
          <Link href="/about" className={cn(textLink, "shrink-0 text-[#b3a8ff]")}>More about me <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}

function Process({ email, cover }: { email: string; cover?: Portfolio }) {
  const tags = [
    ["C", "Client brief", "left-[34%] top-[10%]"],
    ["D", "Interior design", "left-[6%] top-[40%]"],
    ["S", "Site & build", "left-[38%] top-[70%]"],
  ];

  return (
    <section className={cn(wrap, "pb-44 pt-24")}>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h2 className={h2}>My process, now your project&apos;s.</h2>
          <p className={cn(muted, "mt-3 text-lg")}>Client, design and construction in one clear conversation.</p>
        </div>
        <div className="flex items-center gap-6 text-[15px]">
          <a href={`mailto:${email}`} className={cn(primaryBtn, "h-[42px] px-6")}>Start a project</a>
          <Link href="/experience" className={textLink}>Experience</Link>
        </div>
      </div>

      <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
        <ProcessItem title="Shared Direction" text="Brief, layout and site conditions agreed together, so nothing is lost in handoff.">
          <div className="h-full [mask-image:radial-gradient(closest-side,#000_60%,transparent)]"><RoomScene variant={2} /></div>
          {tags.map(([initial, label, position]) => (
            <span key={label} className={cn("absolute flex items-center gap-2", position)}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#6f5ee6] text-sm font-medium">{initial}</span>
              <span className="whitespace-nowrap rounded-lg bg-[#2a2a30]/90 px-3 py-1.5 text-[15px]">{label}</span>
            </span>
          ))}
        </ProcessItem>

        <ProcessItem title="Material Library" text="Timber, stone, fabric and paint compared side by side for every room.">
          <p className="border-b border-white/20 px-4 py-3 text-sm text-white/80">Materials</p>
          <div className="grid grid-cols-4 gap-4 p-4 [mask-image:linear-gradient(#000_55%,transparent)]">
            {swatches.map((color, i) => (
              <i key={color} className={cn("h-[68px] rounded-lg bg-gradient-to-br from-white/25 to-black/30", i === 2 && "outline outline-2 outline-offset-4 outline-[#8b7cf6]")} style={{ backgroundColor: color }} />
            ))}
          </div>
          <Cursor label="A" className="left-[68%] top-[38%]" />
          <Cursor label="B" className="left-[24%] top-[64%]" />
        </ProcessItem>

        <ProcessItem title="Visual Presentation" text="Materials, lighting and layout options presented as renders you can compare.">
          <div className="ml-[6%] mt-2 h-[210px] w-[86%] overflow-hidden rounded-xl border-[10px] border-[#d5d5da] bg-black"><Cover portfolio={cover} index={1} /></div>
          <div className="absolute bottom-2 right-0 w-[58%] bg-gradient-to-br from-[#4a4a50] to-[#2c2c31] text-[15px] shadow-2xl">
            <p className="bg-white/5 px-5 py-2.5 text-sm text-white/80">Options</p>
            {["Material", "Lighting"].map((option) => (
              <p key={option} className="flex items-center gap-3 px-5 py-2.5">
                <span className="flex h-[18px] w-[18px] items-center justify-center rounded bg-[#8b7cf6]"><Check className="h-3 w-3" /></span>{option}
              </p>
            ))}
          </div>
        </ProcessItem>
      </div>
    </section>
  );
}

function Cursor({ label, className }: { label: string; className: string }) {
  return (
    <span className={cn("absolute", className)}>
      <MousePointer2 className="h-5 w-5 fill-white" />
      <span className="-mt-1 ml-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#8b7cf6] font-medium">{label}</span>
    </span>
  );
}

function ProcessItem({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <article>
      <div aria-hidden="true" className="relative h-[320px] overflow-hidden">{children}</div>
      <h3 className="mt-9 text-lg font-medium">{title}</h3>
      <p className={cn(muted, "mt-2 max-w-[390px] text-[15px] leading-relaxed")}>{text}</p>
    </article>
  );
}

function Projects({ portfolios, isLoading, isError }: { portfolios: Portfolio[]; isLoading: boolean; isError: boolean }) {
  const track = useRef<HTMLDivElement>(null);

  const step = () => {
    const [a, b] = Array.from(track.current?.children ?? []) as HTMLElement[];
    return a && b ? b.offsetLeft - a.offsetLeft : 0;
  };
  const move = (direction: number) => track.current?.scrollBy({ left: direction * step(), behavior: "smooth" });

  // Open on the second project so cards show on both sides.
  useEffect(() => {
    if (portfolios.length > 2) track.current?.scrollTo({ left: step(), behavior: "instant" });
  }, [portfolios.length]);

  const arrow = "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20";

  return (
    <section className="bg-[#1c1b20] py-24">
      <div className={cn(wrap, "flex flex-col justify-between gap-6 md:flex-row md:items-end")}>
        <div>
          <p className="text-sm uppercase tracking-wide text-[#a99dff]">Projects</p>
          <h2 className="mt-4 text-[38px] font-medium leading-[1.2] tracking-tight md:text-[52px]">Every Room.<br />Any Scale.</h2>
        </div>
        <p className={cn(muted, "max-w-[540px] text-lg leading-relaxed md:text-xl md:leading-loose")}>
          From studio apartments to house renovations, each space starts with how people will use it.
        </p>
      </div>

      {portfolios.length > 0 ? (
        <>
          <div
            ref={track}
            className="no-scrollbar relative mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[calc(50%-var(--card)/2)] [--card:min(740px,84vw)] md:gap-10">
            {portfolios.map((portfolio, i) => (
              <Link
                key={portfolio.id}
                href={`/portfolio/${portfolio.id}`}
                className="group relative aspect-[10/7] w-[var(--card)] shrink-0 snap-center overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#a99dff]">
                <div className="h-full transition-transform duration-700 group-hover:scale-105"><Cover portfolio={portfolio} index={i} /></div>
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/85" />
                <h3 className="absolute inset-x-5 top-5 text-xl font-semibold md:inset-x-6 md:text-[30px]">{portfolio.title}</h3>
                <p className="absolute inset-x-5 bottom-5 line-clamp-3 text-sm leading-relaxed md:inset-x-10 md:bottom-9 md:text-lg">{portfolio.description}</p>
              </Link>
            ))}
          </div>
          <div className="mt-9 flex justify-center gap-4">
            <button type="button" aria-label="Previous project" onClick={() => move(-1)} className={arrow}><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label="Next project" onClick={() => move(1)} className={arrow}><ChevronRight className="h-5 w-5" /></button>
          </div>
        </>
      ) : (
        <p role="status" className={cn(muted, "flex h-[320px] items-center justify-center px-6 text-center")}>
          {isLoading ? "Loading projects…" : isError ? "Projects could not be loaded. Please refresh the page." : "No projects published yet."}
        </p>
      )}
    </section>
  );
}

function Footer({ portfolios, companies, email }: { portfolios: Portfolio[]; companies: AboutData["experiences"]; email: string }) {
  const behance = portfolios.find((p) => p.behanceUrl)?.behanceUrl;
  const columns = [
    { title: "Explore", links: navItems },
    { title: "Projects", links: portfolios.slice(0, 6).map((p) => ({ href: `/portfolio/${p.id}`, label: p.title })) },
    { title: "Experience", links: companies.slice(0, 6).map((e) => ({ href: `/experience/${e.id}`, label: shortName(e.company) })) },
  ];
  const field =
    "mt-3 h-12 w-full border border-white/30 bg-transparent px-4 text-[15px] font-normal text-white placeholder:text-[#85838f] focus-visible:border-[#a99dff] focus-visible:outline-none";

  const writeEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`${form.get("interest")} — ${form.get("name")}`);
    window.location.href = `mailto:${email}?subject=${subject}`;
  };

  return (
    <footer className="bg-[#1c1b20] pb-28 pt-24">
      <div className={cn(wrap, "grid gap-12 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1.5fr_300px]")}>
        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="font-medium">{title}</h2>
            <ul className="mt-5 space-y-3.5 text-[15px] text-[#a5a3af]">
              {links.map((link) => <li key={link.href}><Link href={link.href} className="hover:text-white">{link.label}</Link></li>)}
            </ul>
          </nav>
        ))}
        <div>
          <form onSubmit={writeEmail}>
            <label className="block font-medium">Work with me
              <input name="name" required autoComplete="name" placeholder="Enter your name" className={field} />
            </label>
            <label className="mt-5 block text-[15px] font-medium">What do you need?
              <select name="interest" className={cn(field, "[&>option]:bg-[#1c1b20]")}>
                {interests.map((interest) => <option key={interest}>{interest}</option>)}
              </select>
            </label>
            <button type="submit" className={cn(ghostBtn, "mt-5 h-12 px-7")}>Write email</button>
          </form>
          <h2 className="mt-9 font-medium">Find me</h2>
          <div className="mt-4 flex items-center gap-5 text-[15px] text-[#a5a3af]">
            <a href={`mailto:${email}`} aria-label="Email" className="hover:text-white"><Mail className="h-5 w-5" /></a>
            {behance && <a href={behance} target="_blank" rel="noopener noreferrer" className="hover:text-white">Behance</a>}
          </div>
        </div>
      </div>
      <p className={cn(wrap, "mt-20 text-sm text-[#85838f]")}>© {new Date().getFullYear()} Taufania Frinda. All rights reserved.</p>
    </footer>
  );
}
