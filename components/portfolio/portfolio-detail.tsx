"use client"

import { PeriodHover } from "@/components/ui/date-hover"
import { useQuery } from "@tanstack/react-query"
import { useParams, notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Briefcase, MapPin, Calendar, ChevronLeft, ChevronRight, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { Skeleton } from "@/components/ui/skeleton"
import type { Portfolio } from "@/lib/types"
import { useState, useEffect, useRef } from "react"
import { useTranslation } from "@/hooks/use-translation"

function computePeriodLabel(startDate?: string, endDate?: string | null): string {
  if (!startDate) return ""
  const start = new Date(startDate + "-01")
  const end = endDate ? new Date(endDate + "-01") : new Date()
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth())
  const years = Math.floor(months / 12)
  const rem = months % 12
  const duration =
    years > 0 && rem > 0
      ? `${years} thn ${rem} bln`
      : years > 0
      ? `${years} thn`
      : `${rem} bln`
  const startLabel = start.toLocaleDateString("id-ID", { month: "short", year: "numeric" })
  const endLabel = endDate
    ? end.toLocaleDateString("id-ID", { month: "short", year: "numeric" })
    : "Saat ini"
  return `${startLabel} – ${endLabel} · ${duration}`
}

async function fetchPortfolio(id: string): Promise<Portfolio> {
  const res = await fetch(`/api/portfolios/${id}`)
  if (!res.ok) throw new Error("Not found")
  return res.json()
}

function Gallery({ images, title }: { images: Portfolio["images"]; title: string }) {
  const { t } = useTranslation()
  const [api, setApi] = useState<CarouselApi>()
  const [start] = useState(() => Math.max(0, images.findIndex((img) => img.isLogo)))
  const [active, setActive] = useState(start)
  const region = useRef<HTMLDivElement>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const swipe = useRef({ x: 0, y: 0, index: 0 })

  useEffect(() => {
    if (!api) return
    const onSelect = () => setActive(api.selectedScrollSnap())
    api.on("select", onSelect)
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  // Scrolls only the strip; scrollIntoView would move the page as well.
  useEffect(() => {
    const strip = thumbs.current
    const thumb = strip?.children[active] as HTMLElement | undefined
    if (strip && thumb) {
      strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" })
    }
  }, [active])

  const arrow =
    "absolute top-1/2 h-10 w-10 -translate-y-1/2 rounded-full bg-background/80 text-foreground shadow-md backdrop-blur hover:bg-background sm:h-12 sm:w-12"

  return (
    <div data-reveal className="space-y-3">
      <Carousel
        ref={region}
        setApi={setApi}
        opts={{ loop: true, startIndex: start }}
        tabIndex={0}
        aria-label={title}
        className="overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Embla cancels the mousedown that would focus the region, and the arrow keys need that focus. */}
        <CarouselContent
          className="ml-0 cursor-grab touch-pan-y active:cursor-grabbing"
          onClick={() => region.current?.focus({ preventScroll: true })}
          onTouchStart={(e) => {
            const touch = e.touches[0]
            swipe.current = { x: touch.clientX, y: touch.clientY, index: api?.selectedScrollSnap() ?? 0 }
          }}
          onTouchEnd={(e) => {
            const touch = e.changedTouches[0]
            // Embla snaps back after a slow swipe shorter than half the image.
            const dx = touch.clientX - swipe.current.x
            const dy = touch.clientY - swipe.current.y
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) || api?.selectedScrollSnap() !== swipe.current.index) return
            if (dx < 0) api.scrollNext()
            else api.scrollPrev()
          }}
        >
          {images.map((img, i) => {
            const distance = Math.abs(i - active)
            return (
              <CarouselItem key={img.id} className="aspect-video pl-0">
                <img
                  src={img.url}
                  alt={`${title} — ${i + 1}/${images.length}`}
                  loading={distance <= 1 || distance === images.length - 1 ? "eager" : "lazy"}
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              </CarouselItem>
            )
          })}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <Button variant="ghost" size="icon" aria-label={t.common.public.previousImage} className={`${arrow} left-3`} onClick={() => api?.scrollPrev()}>
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <Button variant="ghost" size="icon" aria-label={t.common.public.nextImage} className={`${arrow} right-3`} onClick={() => api?.scrollNext()}>
              <ChevronRight className="h-6 w-6" />
            </Button>
          </>
        )}
      </Carousel>

      {images.length > 1 && (
        <div
          ref={thumbs}
          className="relative flex gap-2 overflow-x-auto pb-1 [@media(hover:hover)]:[&:has(button:hover)>button:not(:hover)]:opacity-40"
        >
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => api?.scrollTo(i, true)}
              aria-current={i === active}
              className={`shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                i === active
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-transparent hover:border-border"
              }`}
            >
              <img src={img.url} alt={`Thumbnail ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function PortfolioDetail({ id }: { id: string }) {
  const { t } = useTranslation()
  const { data: portfolio, isLoading, isError } = useQuery<Portfolio>({
    queryKey: ["portfolio", id],
    queryFn: () => fetchPortfolio(id),
    staleTime: 60 * 1000,
  })

  const images = portfolio?.images || []
  const tags = portfolio?.tags || []
  const exp = portfolio?.experience

  if (isLoading) {
    return (
      <div className="py-8 space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="aspect-video w-full rounded-xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    )
  }

  if (isError || !portfolio) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p>{t.common.public.projectNotFound}</p>
        <Link href="/portfolio" className="text-primary text-sm underline mt-2 block">
          ← {t.common.public.backToPortfolio}
        </Link>
      </div>
    )
  }

  return (
    <article className="py-8 space-y-8">
      {/* Back nav */}
      <Link
        href="/portfolio"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to portfolio
      </Link>

      {/* Image gallery */}
      {images.length > 0 && <Gallery key={portfolio.id} images={images} title={portfolio.title} />}

      {/* Header */}
      <div data-reveal className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">{portfolio.title}</h1>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
             {tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border border-border bg-muted text-muted-foreground"
              >
                <Tag className="w-3 h-3" />
                {tag.name}
              </span>
            ))}
          </div>
        )}

        {portfolio.description && (
          <p className="text-base text-foreground/80 leading-relaxed">{portfolio.description}</p>
        )}
      </div>

      {/* Experience link */}
      {exp && (
        <div data-reveal className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Related Experience
          </p>
          <Link
            href={`/experience/${exp.id}`}
            className="group flex items-start gap-3 hover:opacity-80 transition-opacity"
          >
            <Briefcase className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-sm group-hover:text-primary transition-colors">
                {exp.role}
              </p>
              <p className="text-sm text-muted-foreground">{exp.company}</p>
              {exp.startDate && (
                <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <PeriodHover startDate={exp.startDate} endDate={exp.endDate}>{computePeriodLabel(exp.startDate, exp.endDate)}</PeriodHover>
                  </span>
                  {exp.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {exp.location}
                    </span>
                  )}
                </div>
              )}
              {exp.skills && exp.skills.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {exp.skills.map((s) => (
                    <span
                      key={s.id}
                      className="px-2 py-0.5 rounded-full text-xs border border-border bg-background text-muted-foreground"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        </div>
      )}
    </article>
  )
}
