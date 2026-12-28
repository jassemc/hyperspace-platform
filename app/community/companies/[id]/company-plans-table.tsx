"use client"

import type { ComponentProps } from "react"
import { MembershipTable } from "@/app/community/memberships/membership-table"
import type { MembershipActions } from "@/app/community/memberships/use-membership-mutations"
import {
  cancelCompanyMembershipAction,
  renewCompanyMembershipAction,
  pauseCompanyMembershipAction,
  resumeCompanyMembershipAction,
} from "./actions"

// The memberships module owns the lifecycle actions; these wrappers just
// also revalidate the company page, since that's what the user is looking at.
const COMPANY_ACTIONS: MembershipActions = {
  cancel: cancelCompanyMembershipAction, renew: renewCompanyMembershipAction,
  pause: pauseCompanyMembershipAction, resume: resumeCompanyMembershipAction,
}

/** The memberships list. It names the customer, as some are held by the company's people. */
export function CompanyPlansTable(
  props: Readonly<Omit<ComponentProps<typeof MembershipTable>, "actions" | "showPlanFilter"> & { companyId: string }>,
) {
  return <MembershipTable {...props} actions={COMPANY_ACTIONS} showPlanFilter={false} />
}
