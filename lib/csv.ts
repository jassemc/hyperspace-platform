/** Quoted; a text that starts like a formula gets an apostrophe, or a spreadsheet would run it. */
export const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`

/** Dinars with their millimes: a number for a spreadsheet, also below zero. */
export const money = (amount: number) => amount.toFixed(3).replace(".", ",")

/** `2026-12-31` as `31/12/2026`. */
export const frenchDay = (day: string) => day.split("-").reverse().join("/")

/** For a spreadsheet set to French, as the accountant's is: semicolons, and a mark that says UTF-8. */
export const csvFile = (lines: string[][]) => `\uFEFF${lines.map((line) => line.join(";")).join("\r\n")}\r\n`
