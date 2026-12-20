import type { Experience } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Give the height with `className`. A logo keeps its own ratio and brand colours, on white in every theme; a photo is cropped square. */
export function CompanyLogo({ exp, className }: { exp: Experience; className: string }) {
  const image = exp.images?.find((img) => img.isLogo) ?? exp.images?.[0]
  if (!image) return null
  return (
    <img
      src={image.url}
      alt={exp.company}
      className={cn(
        "border border-border",
        image.isLogo ? "w-auto max-w-full bg-white object-contain p-1.5" : "aspect-square object-cover",
        className,
      )}
    />
  )
}
