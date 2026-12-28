import { dayKey } from "@/lib/format"
import type { WithholdingReportDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/** Quoted; a text that starts like a formula gets an apostrophe, or a spreadsheet would run it. */
const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`

/** A formula that gives the text: a spreadsheet would turn 0012345 into 12345 and round a long number. */
const code = (text: string) => {
  const formula = `="${text.replaceAll('"', '""')}"`
  return `"${formula.replaceAll('"', '""')}"`
}

const money = (amount: number) => amount.toFixed(3).replace(".", ",")

/** For a spreadsheet set to French, as the accountant's is: semicolons, decimal commas, and a mark that says UTF-8. */
export function withholdingsCsv({ rows, total }: WithholdingReportDto): string {
  const lines = [
    ["Date du certificat", "Client", "Facture", "N° de certificat", "Montant retenu (TND)"].map(cell),
    ...rows.map((row) => [
      dayKey(row.paidAt, DEFAULT_TIMEZONE).split("-").reverse().join("/"),
      cell(row.customerName),
      code(row.invoiceNumber),
      code(row.certificateNumber),
      money(row.amount),
    ]),
    [cell("Total"), "", "", "", money(total)],
  ]
  return `\uFEFF${lines.map((line) => line.join(";")).join("\r\n")}\r\n`
}
