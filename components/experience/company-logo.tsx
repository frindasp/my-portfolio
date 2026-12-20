"use client"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { Experience } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Give the height with `className`. Always square: a logo fits inside whole, on white in every theme, and shows its own ratio on hover; a photo is cropped. */
export function CompanyLogo({ exp, className }: { exp: Experience; className: string }) {
  const image = exp.images?.find((img) => img.isLogo) ?? exp.images?.[0]
  if (!image) return null

  const square = (
    <img
      src={image.url}
      alt={exp.company}
      className={cn("aspect-square border border-border", image.isLogo ? "bg-white object-contain p-1" : "object-cover", className)}
    />
  )
  if (!image.isLogo) return square

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip disableHoverableContent>
        <TooltipTrigger asChild>{square}</TooltipTrigger>
        <TooltipContent
          aria-label={exp.company}
          side="right"
          sideOffset={8}
          collisionPadding={12}
          className="z-[10000] max-w-none rounded-2xl border bg-white p-4 shadow-2xl"
        >
          <img src={image.url} alt="" className="max-h-24 max-w-[min(20rem,70vw)] object-contain" />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
