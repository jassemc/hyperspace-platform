"use client"

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { TableSkeleton } from "@/components/table-skeleton"
import { cn } from "@/lib/utils"

/** Query keys owned by a tab's table; they mean nothing on the next tab. */
const TAB_LOCAL_PARAMS = ["page", "pageSize", "name", "status", "kind", "from", "to", "uninvoiced", "code", "source", "resourceId", "createdFrom", "createdTo"]

export interface DetailTab<T extends string> {
  value: T
  label: string
}

/** Same quiet pill as the status tabs above every table (data-table.tsx). */
export function TabCount({ value, active }: Readonly<{ value?: number; active: boolean }>) {
  if (typeof value !== "number") return null
  return (
    <span
      className={cn(
        "ml-2 rounded px-1.5 py-0.5 text-xs tabular-nums",
        active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      )}
    >
      {value}
    </span>
  )
}

function OverviewSkeleton() {
  return (
    <>
      <div className="mx-4 h-44 rounded-xl bg-primary" />
      <div className="grid gap-x-13 gap-y-9 px-4 pt-8 xl:grid-cols-[3fr_2fr]">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </>
  )
}

function TabContentSkeleton({ tab }: Readonly<{ tab: string }>) {
  if (tab === "overview") return <OverviewSkeleton />

  return (
    <div className="w-full">
      <div className="flex items-center justify-between px-4 pb-2">
        <div className="grid gap-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-11 w-40 rounded-lg" />
      </div>
      <div className="px-4">
        <TableSkeleton rows={5} />
      </div>
    </div>
  )
}

/** The strip alone, for a page that changes its own link. */
export function TabStrip<T extends string>({
  tabs,
  selected,
  counts = {},
  onSelect,
}: Readonly<{
  tabs: readonly DetailTab<T>[]
  selected: T
  counts?: Partial<Record<T, number>>
  /** Not called for the tab already open. */
  onSelect: (tab: T) => void
}>) {
  // On a phone the strip is wider than the screen: bring the open tab into it.
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = strip.current
    const tab = list?.querySelector<HTMLElement>("[data-state=active]")
    if (!list || !tab) return
    list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2
  }, [selected])

  return (
    // Inset to match the content, like the status tabs above a table.
    <div className="mx-4 mb-4 border-b">
      <Tabs
        value={selected}
        onValueChange={(value) => {
          if (value !== selected) onSelect(value as T)
        }}
        className="w-full"
      >
        <TabsList ref={strip} variant="line" className="relative max-w-full overflow-x-auto border-b-0">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="min-h-11 text-base">
              {tab.label}
              <TabCount value={counts[tab.value]} active={selected === tab.value} />
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}

/**
 * The tab strip of a details page (member, company). The active tab lives
 * in the URL, so switching is a server navigation: the highlight moves
 * optimistically on click and the body shows a skeleton until the new tab's
 * payload lands, instead of the page appearing frozen. Styled like the
 * status tabs above every table, count pills included.
 */
export function DetailTabs<T extends string>({
  tabs,
  activeTab,
  counts = {},
  children,
}: Readonly<{
  tabs: readonly DetailTab<T>[]
  activeTab: T
  /** Figures shown beside the labels, from the page's payload. */
  counts?: Partial<Record<T, number>>
  children: ReactNode
}>) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [selectedTab, setSelectedTab] = useState<T>(activeTab)

  // Re-sync once the navigation resolves, and on browser back/forward.
  useEffect(() => {
    setSelectedTab(activeTab)
  }, [activeTab])

  const onSelect = (next: T) => {
    setSelectedTab(next)

    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", next)
    for (const key of TAB_LOCAL_PARAMS) params.delete(key)

    startTransition(() => {
      router.push(`?${params.toString()}`)
    })
  }

  const isSwitching = isPending || selectedTab !== activeTab

  return (
    <>
      <TabStrip tabs={tabs} selected={selectedTab} counts={counts} onSelect={onSelect} />

      {isSwitching ? <TabContentSkeleton tab={selectedTab} /> : children}
    </>
  )
}
