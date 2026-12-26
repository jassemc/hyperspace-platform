"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

const EVERY_MS = 60_000
/** Switching windows back and forth should not ask the API each time. */
const REST_MS = 10_000

/** Keeps Today current while someone is looking at it, but never under an open dialog. */
export function AutoRefresh() {
  const router = useRouter()

  useEffect(() => {
    let last = Date.now()
    const refresh = () => {
      const busy = document.querySelector('[role="dialog"], [role="alertdialog"]')
      if (document.hidden || busy || Date.now() - last < REST_MS) return
      last = Date.now()
      router.refresh()
    }
    const timer = setInterval(refresh, EVERY_MS)
    window.addEventListener("focus", refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", refresh)
    }
  }, [router])

  return null
}
