import type { ReactNode } from "react"
import { ListSearch } from "@/components/list-search"

/** What a list page has over its list, one size down: the title, the search and the main action. */
export function TabHeader({
  title,
  search,
  children,
}: Readonly<{
  title: string
  /** What the search says. Left out where the API only searches by customer. */
  search?: string
  children: ReactNode
}>) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 pt-2 pb-4">
      <h2 className="mr-auto text-[1.375rem] leading-tight font-extrabold tracking-tight">{title}</h2>
      {search && <ListSearch placeholder={search} className="order-last w-full sm:order-none sm:w-72" />}
      {children}
    </div>
  )
}
