import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import type { Customer } from "@/components/form/customer-picker"
import type { CreateMembershipDto } from "@/lib/service/HsService"

export type MembershipCustomer = Pick<CreateMembershipDto, "memberId" | "companyId" | "billTo">

/**
 * Who holds a membership and who pays. Three shapes exist, and the API tells
 * them apart by which ids it gets, so none may be made up or dropped (#92):
 * a member; a company, whose credits all its employees share; or both, which
 * is one employee's seat, paid by whoever `billTo` names.
 */
export function membershipCustomer(chosen: {
  memberId?: string
  companyId?: string
  billTo?: string
}): MembershipCustomer | null {
  const { memberId, companyId } = chosen
  if (memberId && companyId) return { memberId, companyId, billTo: chosen.billTo === "member" ? "member" : "company" }
  if (companyId) return { companyId, billTo: "company" }
  if (memberId) return { memberId, billTo: "member" }
  return null
}

/** Whose name the bill is in: the person or the company, never both. */
export const payerOf = ({ memberId, companyId, billTo }: MembershipCustomer): Pick<MembershipCustomer, "memberId" | "companyId"> =>
  billTo === "member" ? { memberId } : { companyId }

/** Where the documents of who pays are, and what is left to bill can be billed. */
export const payerInvoicesPath = ({ memberId, companyId }: Pick<MembershipCustomer, "memberId" | "companyId">): string =>
  memberId ? memberPath(memberId, "invoices") : companyPath(companyId ?? "", "invoices")

/** Who pays, from the answers of the form: whether a ticket is offered follows them, not who uses it. */
export function membershipPayer({
  customer,
  seatId,
  billTo,
}: {
  customer: Pick<Customer, "id" | "kind"> | null
  /** Who in the company uses it; empty is the whole company. */
  seatId: string
  billTo: "company" | "member"
}): Pick<Customer, "id" | "kind"> | null {
  if (!customer) return null
  if (customer.kind === "company" && seatId && billTo === "member") return { id: seatId, kind: "member" }
  return { id: customer.id, kind: customer.kind }
}
