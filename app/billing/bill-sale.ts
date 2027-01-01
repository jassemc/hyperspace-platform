import type { SaleDocument } from "@/components/form/document"
import { createInvoice, createTicket, getListCharges, recordPayment } from "@/lib/service"
import type { ChargeDto, PaymentMethod } from "@/lib/service/HsService"
import { unfinishedBy, type Unfinished } from "./sale-steps"

/** The charges this sale made. */
async function chargesOf(membershipId: string): Promise<ChargeDto[]> {
  const page = await getListCharges({ limit: 100, offset: 0, sort: "DESC", uninvoiced: true, membershipId })
  return (page.results ?? []) as ChargeDto[]
}

/**
 * Bills what was just sold, for a server action. It never throws: the sale is
 * made, so what failed is reported to be done by hand.
 */
export async function billSale({
  memberId,
  companyId,
  membershipId,
  document,
  method,
  reference,
}: {
  memberId?: string
  companyId?: string
  membershipId: string
  document: SaleDocument
  /** Leave it out for an invoice that is not paid yet. */
  method?: PaymentMethod
  reference?: string
}): Promise<Unfinished[]> {
  if (document === "later") return []

  try {
    const charges = await chargesOf(membershipId)
    // Nothing to pay needs no document: no charges, or a discount takes all of them off. Before VAT, as the
    // API decides it: VAT is rounded line by line, which can leave 0.001 over.
    if (Math.round(charges.reduce((sum, { amountHt }) => sum + amountHt, 0) * 1000) === 0) return []
    const chargeIds = charges.map(({ id }) => id)

    if (document === "ticket") {
      if (!method || method === "withholding") {
        return [{ step: "ticket", reason: "A receipt is paid in full at once, so choose how it is paid." }]
      }
      await createTicket({ memberId, companyId, chargeIds, method, reference })
      return []
    }

    const invoice = await createInvoice({ memberId, companyId, chargeIds })
    if (!method || invoice.totalTtc <= 0) return []
    try {
      await recordPayment(invoice.id, { amount: invoice.totalTtc, method, reference })
      return []
    } catch (error) {
      return [unfinishedBy("payment", error)]
    }
  } catch (error) {
    return [unfinishedBy(document, error)]
  }
}
