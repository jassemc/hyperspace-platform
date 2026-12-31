"use client"

import type { ReactNode } from "react"
import { TabStrip } from "@/components/detail-tabs"
import { CardSkeleton, ReportCards } from "./report-card"
import { useReportNavigation } from "./report-navigation"
import { readTab, REPORT_TABS, TAB_LABELS, type ReportTab } from "./report-period"

const TABS = REPORT_TABS.map((value) => ({ value, label: TAB_LABELS[value] }))

/** The strip, and under it the open tab, or grey cards while a tab or a period loads. */
export function ReportTabs({ activeTab, children }: Readonly<{ activeTab: ReportTab; children: ReactNode }>) {
  const { asked, pending, go } = useReportNavigation()
  const selected = pending ? readTab(asked.get("tab") ?? undefined) : activeTab

  return (
    <>
      <TabStrip tabs={TABS} selected={selected} onSelect={(tab) => go({ tab })} />
      {pending ? <TabSkeleton /> : children}
    </>
  )
}

export function TabSkeleton() {
  return (
    <ReportCards>
      <CardSkeleton wide />
      <CardSkeleton />
      <CardSkeleton />
    </ReportCards>
  )
}
