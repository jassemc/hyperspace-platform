import { cell, csvFile, frenchDay, money } from "@/lib/csv"
import type { TicketReportDto, TicketReportSumDto } from "@/lib/service/HsService"

const amounts = ({ ht, vat, ttc }: Pick<TicketReportSumDto, "ht" | "vat" | "ttc">) => [ht, vat, ttc].map(money)
const sum = (label: string, of: TicketReportSumDto) => [cell(label), "", "", ...amounts(of)]

/** The two last lines are part of the sales and can hold the same ticket, so nothing is taken off here: the accountant decides. */
export const ticketsCsv = ({ rows, sales, deposits, replacedByInvoice, replacedEarlierInvoice }: TicketReportDto): string =>
  csvFile([
    ["Date", "Taux TVA", "Type", "HT", "TVA", "TTC"].map(cell),
    ...rows.map((row) => [
      frenchDay(row.day),
      String(row.vatRate).replace(".", ","),
      cell(row.deposit ? "Dépôt" : "Vente"),
      ...amounts(row),
    ]),
    sum("Total ventes", sales),
    sum("Total dépôts", deposits),
    sum("Dont remplacés par une facture", replacedByInvoice),
    sum("Dont factures d'un mois précédent", replacedEarlierInvoice),
  ])
