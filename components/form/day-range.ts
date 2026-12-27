/** Whole days, both included. Without a last day it goes on. */
export interface DayRange {
  from: string
  to: string | null
}

/** The range after a click on `day`: the first day, then the last, then over again. */
export function nextRange(range: DayRange | null, day: string): DayRange {
  if (!range || range.to || day < range.from) return { from: day, to: null }
  return { from: range.from, to: day }
}
