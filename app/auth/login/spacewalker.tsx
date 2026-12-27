/** An astronaut on a tether, tied to the end of the word it is placed in. */
export function Spacewalker() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1/2 left-full h-12 w-16 origin-bottom-left motion-safe:animate-spacewalk"
    >
      <svg viewBox="0 0 64 48" fill="none" className="absolute inset-0 size-full text-muted-foreground">
        <path d="M2 47C18 50 10 30 24 32S33 24 40 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="absolute top-0 right-0 rotate-12 text-3xl leading-none">🧑‍🚀</span>
    </span>
  )
}
