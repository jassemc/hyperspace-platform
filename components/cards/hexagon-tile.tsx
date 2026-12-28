import { NamedIcon } from "@/components/named-icon"

/** The hexagons of the booking page where there is no photo, with an icon or else the first letter. Fills its box. */
export function HexagonTile({
  id,
  name,
  icon,
}: Readonly<{
  /** Names the pattern, so it has to be its own. */
  id: string
  name: string
  icon?: string | null
}>) {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-secondary">
      <svg className="absolute inset-0 size-full text-primary/10">
        <defs>
          <pattern id={`hexagons-${id}`} width="56" height="97" patternUnits="userSpaceOnUse" patternTransform="scale(0.8)">
            <path
              d="M28 0 L56 16 V48 L28 64 L0 48 V16 Z M28 64 L56 80 V112 L28 128 L0 112 V80 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#hexagons-${id})`} />
      </svg>
      {icon ? (
        <NamedIcon icon={icon} className="relative size-9 text-primary/60 @2xl:size-12" />
      ) : (
        <span className="relative text-5xl font-extrabold text-primary/30">{name.trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  )
}
