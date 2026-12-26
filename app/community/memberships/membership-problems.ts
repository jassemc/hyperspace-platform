/** What a refused membership means to the person at the desk. */
export const MEMBERSHIP_PROBLEMS: Record<string, string> = {
  customer_required: "Choose a customer first.",
  plan_archived: "That plan is no longer sold. Choose another one.",
  membership_before_company_start: "The membership cannot start before the company became a customer. Choose a later day.",
  membership_end_before_start: "The last day is before the first day.",
  cancelled_membership_needs_end: "A cancelled membership must keep a last day.",
  extra_not_on_plan: "One of the extras is no longer offered with this plan. Close the form and open it again.",
  membership_not_found: "This membership no longer exists.",
}
