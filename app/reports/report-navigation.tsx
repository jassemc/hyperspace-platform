"use client"

import { createContext, useContext, useOptimistic, useTransition, type ReactNode } from "react"
import { useRouter, useSearchParams } from "next/navigation"

interface Navigation {
  /** The link as last asked for, before its page has arrived. */
  asked: URLSearchParams
  pending: boolean
  /** Changes these keys of the link and keeps the others. */
  go: (changes: Record<string, string>) => void
}

const NavigationContext = createContext<Navigation | null>(null)

/** The strip and the picker share this, so that a second click made while the first still loads builds on it. */
export function ReportNavigation({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [search, setSearch] = useOptimistic(useSearchParams().toString())
  const asked = new URLSearchParams(search)

  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams({ ...Object.fromEntries(asked), ...changes }).toString()
    startTransition(() => {
      setSearch(next)
      router.push(`?${next}`)
    })
  }

  return <NavigationContext value={{ asked, pending, go }}>{children}</NavigationContext>
}

export function useReportNavigation(): Navigation {
  const navigation = useContext(NavigationContext)
  if (!navigation) throw new Error("The strip and the picker of Reports need ReportNavigation around them")
  return navigation
}
