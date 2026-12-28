"use client"

import { useEffect, useState } from "react"
import type { MembershipQuoteDto } from "@/lib/service/HsService"
import { quoteOnboardingAction } from "./actions"

/** A typed code is priced once the typing pauses, not on every key. */
const PAUSE_MS = 300

/** What the server would charge for this opportunity. It is the API's own answer, so it equals the real charges. */
export function useConversionQuote(input: { opportunityId: string; startsAt: string; discountCode: string | null }, skip: boolean) {
  const { opportunityId, startsAt, discountCode } = input
  const key = JSON.stringify([opportunityId, startsAt, discountCode])
  const [answer, setAnswer] = useState<{ key: string; error: string | null } | null>(null)
  // The last price stays in view while the next one is on its way.
  const [quote, setQuote] = useState<MembershipQuoteDto | null>(null)

  useEffect(() => {
    if (skip || !startsAt) return
    let cancelled = false
    const timer = setTimeout(() => {
      quoteOnboardingAction({ opportunityId, startsAt, discountCode })
        .catch(() => ({ quote: undefined, error: "The price could not be worked out." }))
        .then((result) => {
          if (cancelled) return
          if (result.quote) setQuote(result.quote)
          setAnswer({ key, error: result.quote ? null : (result.error ?? "The price could not be worked out.") })
        })
    }, PAUSE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [skip, key, opportunityId, startsAt, discountCode])

  const settled = answer?.key === key
  return { quote, error: settled ? answer.error : null, settled }
}
