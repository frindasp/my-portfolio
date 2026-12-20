"use client";

import { MapPin, Mail } from "lucide-react";
import { CvViewer } from "./cv-viewer";
import { useTranslation } from "@/hooks/use-translation";

interface AboutSectionProps {
  location: string;
  email: string;
  content: string;
  cv?: string | null;
}

export function AboutSection({ location, email, content, cv }: AboutSectionProps) {
  const { t } = useTranslation();
  return (
    <section>
      <div data-reveal className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <MapPin className="w-4 h-4" />
        <span>{location}</span>
      </div>

      <h1 data-reveal className="text-4xl font-bold tracking-tight mb-6">{t.common.nav.about}</h1>

      <div className="space-y-4 text-base leading-relaxed text-foreground/80">
        <div
          data-reveal
          className="prose prose-sm max-w-none dark:prose-invert [&_p]:mb-3 [&_ul]:list-disc [&_ul]:ml-4 [&_ol]:list-decimal [&_ol]:ml-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-foreground"
          dangerouslySetInnerHTML={{ __html: content }}
        />

        <div data-reveal className="flex items-center gap-2 pt-2 text-sm text-muted-foreground">
          <Mail className="w-4 h-4 shrink-0" />
          <a
            href={`mailto:${email}`}
            className="hover:text-foreground transition-colors underline underline-offset-4"
          >
            {email}
          </a>
        </div>

        {cv && <CvViewer url={cv} />}
      </div>
    </section>
  );
}
