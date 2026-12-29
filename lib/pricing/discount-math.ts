/**
 * Mirror of the backend's discount-math.util (spec §4) for previews only —
 * the server figure is authoritative. It reduces the main line only, an amount
 * off clamped at it; a percentage sold before `planFeeOnly` hits every line.
 */
export interface DiscountValue {
  percentOff?: number | null
  amountOffHt?: number | null
  /** Kept with a membership. A plan discount sold now always has it. */
  planFeeOnly?: boolean
}
export interface DiscountLine {
  key: string
  amountHt: number
}

const round3 = (n: number) => Math.round(n * 1000) / 1000

export function applyDiscount(
  d: DiscountValue,
  lines: DiscountLine[],
  mainKey: string
): { key: string; discountHt: number }[] {
  if (d.percentOff !== null && d.percentOff !== undefined) {
    return lines
      .filter((l) => !d.planFeeOnly || l.key === mainKey)
      .map((l) => ({ key: l.key, discountHt: -round3((l.amountHt * d.percentOff!) / 100) }))
      .filter((l) => l.discountHt !== 0)
  }
  const main = lines.find((l) => l.key === mainKey)
  if (!main || d.amountOffHt === null || d.amountOffHt === undefined) return []
  const discountHt = -round3(Math.min(d.amountOffHt, main.amountHt))
  return discountHt === 0 ? [] : [{ key: main.key, discountHt }]
}

export function totalDiscount(d: DiscountValue, lines: DiscountLine[], mainKey: string): number {
  return round3(applyDiscount(d, lines, mainKey).reduce((s, l) => s + l.discountHt, 0))
}
