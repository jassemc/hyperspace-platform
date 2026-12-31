import { cell, csvFile, frenchDay, money } from "@/lib/csv"
import { dayKey } from "@/lib/format"
import type { WithholdingReportDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/** A formula that gives the text: a spreadsheet would turn 0012345 into 12345 and round a long number. */
const code = (text: string) => {
  const formula = `="${text.replaceAll('"', '""')}"`
  return `"${formula.replaceAll('"', '""')}"`
}

export const withholdingsCsv = ({ rows, total }: WithholdingReportDto): string =>
  csvFile([
    ["Date du certificat", "Client", "Facture", "N° de certificat", "Montant retenu (TND)"].map(cell),
    ...rows.map((row) => [
      frenchDay(dayKey(row.paidAt, DEFAULT_TIMEZONE)),
      cell(row.customerName),
      code(row.invoiceNumber),
      code(row.certificateNumber),
      money(row.amount),
    ]),
    [cell("Total"), "", "", "", money(total)],
  ])
