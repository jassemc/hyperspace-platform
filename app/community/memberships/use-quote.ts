"use client"

import { useEffect, useRef, useState } from "react"
import type { MembershipQuoteDto, QuoteMembershipDto } from "@/lib/service/HsService"
import { quoteMembershipAction } from "./actions"

/** A typed amount is priced once the typing pauses, not on every key. */
const PAUSE_MS = 300
const FAILED = "The price could not be worked out."

type Answer<T> = { quote?: T; error?: string; problemType?: string }

/**
 * What the server would charge, asked again each time `key` changes. It is the API's own
 * answer, so it equals the real charges. The last price stays in view while the next is on its way.
 */
export function useQuote<T>(key: string | null, ask: () => Promise<Answer<T>>) {
  const [answer, setAnswer] = useState<{ key: string; error: string | null; problemType?: string } | null>(null)
  const [quote, setQuote] = useState<T | null>(null)
  const latest = useRef(ask)
  useEffect(() => {
    latest.current = ask
  })

  useEffect(() => {
    if (key === null) return
    let cancelled = false
    const timer = setTimeout(() => {
      latest
        .current()
        .catch((): Answer<T> => ({ error: FAILED }))
        .then((result) => {
          if (cancelled) return
          if (result.quote) setQuote(result.quote)
          setAnswer({ key, error: result.quote ? null : (result.error ?? FAILED), problemType: result.problemType })
        })
    }, PAUSE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key])

  const settled = key !== null && answer?.key === key
  return { quote: key === null ? null : quote, error: settled ? answer.error : null, problemType: settled ? answer.problemType : undefined, settled }
}

/** The price of a sale with these terms; null while there is no plan to price. */
export function useMembershipQuote(terms: QuoteMembershipDto | null) {
  return useQuote<MembershipQuoteDto>(terms && JSON.stringify(terms), () => quoteMembershipAction(terms!))
}
