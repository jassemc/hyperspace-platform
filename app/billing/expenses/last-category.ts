const KEY = "hs:last-expense-category"

/** The category of the last expense recorded in this browser. */
export function lastCategory(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function rememberCategory(id: string) {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // Some private windows keep nothing. The next expense then starts with the default.
  }
}
