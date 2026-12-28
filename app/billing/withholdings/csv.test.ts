import { describe, expect, it } from "vitest"
import { withholdingsCsv } from "./csv"

const row = {
  id: "p1",
  invoiceId: "i1",
  invoiceNumber: "HS-2026-0042",
  customerName: "Atelier Nord SARL",
  certificateNumber: "RS-1",
  amount: 17.85,
  paidAt: "2026-12-28T10:00:00.000Z",
}

const linesOf = (rows: (typeof row)[], total: number) => withholdingsCsv({ rows, total }).split("\r\n")

describe("withholdingsCsv", () => {
  it("writes a line per certificate, then the total", () => {
    expect(linesOf([row], 17.85)).toEqual([
      '\uFEFF"Date du certificat";"Client";"Facture";"N° de certificat";"Montant retenu (TND)"',
      '28/12/2026;"Atelier Nord SARL";"=""HS-2026-0042""";"=""RS-1""";17,850',
      '"Total";;;;17,850',
      "",
    ])
  })

  it("gives the day it was in Tunis", () => {
    expect(linesOf([{ ...row, paidAt: "2026-12-31T23:30:00.000Z" }], 17.85)[1]).toMatch(/^01\/01\/2027;/)
  })

  it.each([
    ["0012345", '"=""0012345"""'],
    ["20261234567890123456", '"=""20261234567890123456"""'],
    ['A"1', '"=""A""""1"""'],
  ])("keeps certificate %s exactly as it is", (certificateNumber, written) => {
    expect(linesOf([{ ...row, certificateNumber }], 1)[1]).toContain(`;${written};`)
  })

  it("keeps a name with quotes, semicolons or a formula as text", () => {
    expect(linesOf([{ ...row, customerName: 'A "B"; C' }], 1)[1]).toContain(';"A ""B""; C";')
    expect(linesOf([{ ...row, customerName: "=1+1" }], 1)[1]).toContain(`;"'=1+1";`)
  })
})
