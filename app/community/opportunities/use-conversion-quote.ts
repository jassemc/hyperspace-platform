"use client"

import { useQuote } from "@/app/community/memberships/use-quote"
import type { OnboardingQuoteDto } from "@/lib/service/HsService"
import { quoteOnboardingAction } from "./actions"

/** What the server would charge for this opportunity; null while there is nothing to price. */
export function useConversionQuote(terms: OnboardingQuoteDto | null) {
  return useQuote(terms && JSON.stringify(terms), () => quoteOnboardingAction(terms!))
}
