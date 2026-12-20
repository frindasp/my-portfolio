"use client";

import { useQuery } from "@tanstack/react-query";
import { AboutSection } from "./about-section";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "@/hooks/use-translation";
import { pickLanguage } from "@/lib/bilingual";

interface AboutData {
  about: {
    id: string;
    location: string;
    email: string;
    content: string;
  } | null;
  experiences: unknown[];
}

const DEFAULT_CONTENT = `<p>I am an Architecture graduate with professional experience as an Interior Designer, as well as previous internships and freelance projects. My work covers site measurement, design concept development, 3D visualization, and technical drawings for residential renovations and exhibition booths.</p><p>I am proficient in design software, adaptable, and collaborative, with strong skills in planning, supervision, and quality control. I am seeking opportunities as an Interior Designer or Junior Architect to further grow, develop my skills, and contribute to innovative projects.</p><p>Please feel free to contact me via email or direct message if there are any job opportunities that match my qualifications.</p>`;

async function fetchAboutData(): Promise<AboutData> {
  const res = await fetch("/api/about");
  if (!res.ok) throw new Error("Failed to fetch about data");
  return res.json();
}

export function AboutContent() {
  const { lang, t } = useTranslation();
  const { data, isLoading, isError } = useQuery<AboutData>({
    queryKey: ["about"],
    queryFn: fetchAboutData,
    staleTime: 60 * 1000,
  });

  const location = data?.about?.location ?? "Jakarta, Indonesia";
  const email = data?.about?.email ?? "taufaniafrinda21@gmail.com";
  const { html, cv } = pickLanguage(data?.about?.content ?? DEFAULT_CONTENT, lang);

  if (isLoading) {
    return (
      <div className="w-full space-y-4 py-8">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full py-16 text-center text-muted-foreground">
        <p className="text-sm">{t.common.public.loadAboutError}</p>
      </div>
    );
  }

  return (
    <div className="w-full py-8">
      <AboutSection location={location} email={email} content={html} cv={cv} />
    </div>
  );
}
