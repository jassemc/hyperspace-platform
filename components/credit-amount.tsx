import { CreditPile } from "./hexagon"

/** From this many credits on, hexagons are slower to count than a figure is to read. */
const FIGURE_FROM = 5
const PILE = 4

/** How a movement of credits is drawn: one hexagon each, or a pile beside the figure. */
export function creditAmount(delta: number) {
  const size = Math.abs(delta)
  if (Number.isInteger(size) && size < FIGURE_FROM) return { hexagons: size, figure: null }
  return { hexagons: size < FIGURE_FROM ? 1 : PILE, figure: String(size) }
}

/** A movement of credits: added or used, and how many. */
export function CreditAmount({ delta }: Readonly<{ delta: number }>) {
  const used = delta < 0
  const { hexagons, figure } = creditAmount(delta)
  return (
    <span className="inline-flex items-center gap-1.5 font-bold tabular-nums">
      <span className="sr-only">{used ? `${-delta} used` : `${delta} added`}</span>
      <CreditPile count={hexagons} used={used} piled={figure !== null} />
      {figure && <span aria-hidden="true">{figure}</span>}
    </span>
  )
}
