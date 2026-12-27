const ARM = "M33 28L42 20"
const LIMBS = "M15 28L7 35M20 39L16 50M28 39L34 48"

/** An astronaut on a tether, tied to the end of the word it is placed in. */
export function Spacewalker() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute bottom-1/2 left-full h-16 w-18 origin-bottom-left overflow-visible motion-safe:animate-spacewalk"
    >
      <path d="M2 63C20 67 10 46 24 48S36 42 45 36" strokeWidth="1.5" className="stroke-muted-foreground" />
      <g transform="translate(29 2) rotate(14 24 28) scale(0.92)" strokeWidth="2" className="fill-white stroke-foreground">
        <rect x="9" y="22" width="30" height="17" rx="5" className="fill-waiting" />
        <path d={LIMBS} strokeWidth="9" />
        <path d={LIMBS} strokeWidth="5" className="stroke-white" />
        <g className="origin-[33px_28px] motion-safe:animate-spacewave">
          <path d={ARM} strokeWidth="9" />
          <path d={ARM} strokeWidth="5" className="stroke-white" />
        </g>
        <rect x="14" y="22" width="20" height="20" rx="7" />
        <path d="M24 29.5l3.5 2v4l-3.5 2-3.5-2v-4z" strokeWidth="1.25" className="fill-waiting" />
        <circle cx="24" cy="14" r="12" />
        <rect x="15" y="8" width="18" height="13" rx="6" strokeWidth="1.5" className="fill-primary" />
        <path d="M19 13.5c.4-1.4 1.3-2.2 2.8-2.4" strokeWidth="1.75" className="stroke-white" />
      </g>
    </svg>
  )
}
