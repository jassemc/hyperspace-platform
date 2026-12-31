"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useReportNavigation } from "./report-navigation"
import type { ReportTab } from "./report-period"

/** A link to another tab: a plain click goes through the strip, so that the page shows at once that it loads. */
export function ReportTabLink({
  tab,
  href,
  className,
  children,
}: Readonly<{ tab: ReportTab; href: string; className?: string; children: ReactNode }>) {
  const { go } = useReportNavigation()
  return (
    <Link
      href={href}
      prefetch={false}
      className={className}
      onNavigate={(event) => {
        event.preventDefault()
        go({ tab })
      }}
    >
      {children}
    </Link>
  )
}
