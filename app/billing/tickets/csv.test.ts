import { describe, expect, it } from "vitest"
import type { TicketReportDto } from "@/lib/service/HsService"
import { ticketsCsv } from "./csv"

const none = { count: 0, ht: 0, vat: 0, ttc: 0 }

const report: TicketReportDto = {
  rows: [
    { day: "2027-01-05", vatRate: 19, deposit: false, ht: 100, vat: 19, ttc: 119 },
    { day: "2027-01-05", vatRate: 0, deposit: true, ht: 50, vat: 0, ttc: 50 },
    { day: "2027-01-06", vatRate: 5.5, deposit: false, ht: -10.5, vat: -0.578, ttc: -11.078 },
  ],
  sales: { count: 2, ht: 89.5, vat: 18.422, ttc: 107.922 },
  deposits: { count: 1, ht: 50, vat: 0, ttc: 50 },
  replacedByInvoice: { count: 1, ht: 100, vat: 19, ttc: 119 },
  replacedEarlierInvoice: { count: 1, ht: 100, vat: 19, ttc: 119 },
}

describe("ticketsCsv", () => {
  it("writes a line per day, rate and type, then the sums as the API gives them", () => {
    expect(ticketsCsv(report).split("\r\n")).toEqual([
      '\uFEFF"Date";"Taux TVA";"Type";"HT";"TVA";"TTC"',
      '05/01/2027;19;"Vente";100,000;19,000;119,000',
      '05/01/2027;0;"Dépôt";50,000;0,000;50,000',
      '06/01/2027;5,5;"Vente";-10,500;-0,578;-11,078',
      '"Total ventes";;;89,500;18,422;107,922',
      '"Total dépôts";;;50,000;0,000;50,000',
      '"Dont remplacés par une facture";;;100,000;19,000;119,000',
      "\"Dont factures d'un mois précédent\";;;100,000;19,000;119,000",
      "",
    ])
  })

  it("still has its last lines for days without a ticket", () => {
    const empty = { rows: [], sales: none, deposits: none, replacedByInvoice: none, replacedEarlierInvoice: none }
    expect(ticketsCsv(empty).split("\r\n")).toHaveLength(6)
  })
})
