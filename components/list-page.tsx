import { Suspense, type ReactNode } from "react"
import { PageTitle } from "@/components/page-title"
import { TableSkeleton } from "@/components/table-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

/** The title and the main action of a list page, on one line. */
export function ListHeader({
  title,
  light,
  children,
}: Readonly<{ title: string; light?: ReactNode; children?: ReactNode }>) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pb-4">
      <PageTitle light={light}>{title}</PageTitle>
      {/* A search box takes the whole line on a phone. */}
      <div className="flex flex-wrap items-center gap-3 has-[input]:w-full sm:has-[input]:w-auto">{children}</div>
    </div>
  )
}

/** Every list page: the header, then the list itself. */
export function ListPage({
  title,
  light,
  action,
  skeleton = <TableSkeleton />,
  children,
}: Readonly<{
  title: string
  light?: ReactNode
  action: ReactNode
  /** The list before it is loaded, for one that is not a table. */
  skeleton?: ReactNode
  children: ReactNode
}>) {
  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title={title} light={light}>
        {action}
      </ListHeader>
      <Suspense fallback={skeleton}>{children}</Suspense>
    </div>
  )
}

/** A list page before its data is in, in the same places. */
export function ListPageLoading({ skeleton = <TableSkeleton /> }: Readonly<{ skeleton?: ReactNode }>) {
  return (
    <div className="w-full pt-6 pb-8">
      <div className="flex items-center justify-between gap-6 px-4 pb-4">
        <Skeleton className="h-8 w-56 md:h-12.5" />
        <Skeleton className="h-11 w-36 rounded-lg" />
      </div>
      {skeleton}
    </div>
  )
}
