import { useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"

/** Changes what the address asks the calendar for; null leaves a part out. */
export function useCalendarAddress() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, startTransition] = useTransition()

  const go = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key)
      else params.set(key, value)
    }
    startTransition(() => router.replace(`?${params.toString()}`, { scroll: false }))
  }

  return { go, loading }
}
