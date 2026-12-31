"use client"

import { useQuote } from "@/app/community/memberships/use-quote"
import { quoteOnboardingAction } from "./actions"

/** What the server would charge for this opportunity. */
export function useConversionQuote(input: { opportunityId: string; startsAt: string; discountCode: string | null }, skip: boolean) {
  const { opportunityId, startsAt, discountCode } = input
  const key = skip || !startsAt ? null : JSON.stringify([opportunityId, startsAt, discountCode])
  return useQuote(key, () => quoteOnboardingAction({ opportunityId, startsAt, discountCode }))
}
