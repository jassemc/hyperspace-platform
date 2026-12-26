import { Skeleton } from "@/components/ui/skeleton"

/** The tabs, the search box and the rows of a list, before they are loaded. */
export function TableSkeleton({ rows = 8 }: Readonly<{ rows?: number }>) {
  return (
    <div className="w-full px-4">
      <Skeleton className="h-11 w-full max-w-xl rounded-lg" />
      <div className="mt-6 divide-y border-t">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="py-4">
            <Skeleton className="h-6 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
