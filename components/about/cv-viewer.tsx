"use client";

import { Download, ExternalLink, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useTranslation } from "@/hooks/use-translation";

/** Shows the PDF in the browser's own viewer. Phones often cannot do that inside a page, so the links stay next to it. */
export function CvViewer({ url }: { url: string }) {
  const { t } = useTranslation();
  const p = t.common.public;
  const link = "inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground";

  return (
    <Dialog>
      <DialogTrigger
        data-reveal
        className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 font-medium text-brand-foreground transition hover:brightness-110">
        <FileText className="h-4 w-4" />
        {p.viewCv}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="z-[100] flex h-[90dvh] max-w-5xl flex-col">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pr-8">
          <DialogTitle className="mr-auto">CV — Taufania Frinda</DialogTitle>
          <a href={url} target="_blank" rel="noopener noreferrer" className={link}>
            <ExternalLink className="h-4 w-4" /> {p.openInNewTab}
          </a>
          <a href={`${url}?ik-attachment=true`} className={link}>
            <Download className="h-4 w-4" /> {p.download}
          </a>
        </div>
        <iframe src={url} title={p.viewCv} className="min-h-0 w-full flex-1 rounded-lg border bg-muted" />
      </DialogContent>
    </Dialog>
  );
}
