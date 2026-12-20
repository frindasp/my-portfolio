"use client"

import { useQuery } from "@tanstack/react-query"
import { ExperienceSection } from "./experience-section"
import { Skeleton } from "@/components/ui/skeleton"
import type { AboutData } from "@/lib/types"
import { useTranslation } from "@/hooks/use-translation"

async function fetchAboutData(): Promise<AboutData> {
  const res = await fetch("/api/about")
  if (!res.ok) throw new Error("Failed to fetch experience data")
  return res.json()
}

export function ExperienceContent() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useQuery<AboutData>({
    queryKey: ["about"],
    queryFn: fetchAboutData,
    staleTime: 60 * 1000,
  })

  const experiences = data?.experiences ?? []

  if (isLoading) {
    return (
      <div className="w-full space-y-10 py-8">
        <div className="flex items-center gap-2 mb-6">
          <Skeleton className="h-5 w-5 rounded" />
          <Skeleton className="h-7 w-40" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="pl-8 space-y-2 border-l border-border ml-3">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-64" />
            <div className="flex gap-2 mt-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="w-full py-16 text-center text-muted-foreground">
        <p className="text-sm">{t.common.public.loadExperienceError}</p>
      </div>
    )
  }

  return (
    <div className="w-full py-8">
      <ExperienceSection experiences={experiences} />
    </div>
  )
}
