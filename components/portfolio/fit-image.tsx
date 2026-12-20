/** Shows the whole image at any ratio and fills the leftover space with a blur of itself. */
export function FitImage({ src, alt, loading }: { src: string; alt: string; loading?: "eager" | "lazy" }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img src={src} alt="" aria-hidden="true" loading={loading} className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
      <img src={src} alt={alt} loading={loading} className="relative h-full w-full object-contain" />
    </div>
  )
}
