/** `LOAD_FAILED` for figures that are not a list. */
export const FIGURES_FAILED = "Could not load this. Reload to try again."

export const counted = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

/** A fraction as a whole percentage. */
export const percent = (fraction: number): string => `${Math.round(fraction * 100)}%`

/** A part of a total as a whole percentage, a dash when there is no total. */
export const shareText = (part: number, total: number): string => (total > 0 ? percent(Math.max(part, 0) / total) : "–")

/** A change with its sign: "+3", "0" or "-2". */
export const signed = (change: number): string => (change > 0 ? `+${change}` : String(change))

export const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
