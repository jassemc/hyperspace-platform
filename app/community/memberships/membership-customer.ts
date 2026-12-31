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
