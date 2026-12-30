/** The sum to the millime, without the noise of floating point. */
export const addUp = (amounts: number[]): number =>
  Math.round(amounts.reduce((sum, amount) => sum + amount, 0) * 1000) / 1000
