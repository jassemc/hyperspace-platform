"use client"

import { useEffect, useState } from "react"

/**
 * Next.js 15.5 ships a React that can miss the moment a page's data arrives: the click
 * loads everything, and the page never changes. Any update makes React look again.
 * Try without it after the next upgrade of Next.js: switch tabs on a person's page.
 */
export function NavigationNudge() {
  const [, look] = useState(0)
  useEffect(() => {
    const observer = new PerformanceObserver((list) => {
      const fetched = list.getEntriesByType("resource").some((entry) => (entry as PerformanceResourceTiming).initiatorType === "fetch")
      if (fetched) look((n) => n + 1)
    })
    observer.observe({ type: "resource" })
    return () => observer.disconnect()
  }, [])
  return null
}
