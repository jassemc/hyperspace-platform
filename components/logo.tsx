/** The hexagon and the name. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg tracking-tight">
      <svg width="34" height="38" viewBox="0 0 34 38" aria-hidden="true">
        <path d="M17 2 32 10.5v17L17 36 2 27.5v-17Z" fill="#fff" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M19 10l1.9 4.1 4.4.5-3.2 3.1.8 4.4L19 20l-3.9 2.1.8-4.4-3.2-3.1 4.4-.5z" fill="currentColor" />
        <path d="M14 22l-3 6M18 22.5l-3 6M22 23l-2 5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span>
        <b className="font-extrabold">Hyper</b>
        <span className="font-extralight">space</span>
      </span>
    </span>
  )
}
