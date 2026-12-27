import { Skeleton } from "@/components/ui/skeleton"

/** The tabs, the search box and the cards of a list, before they are loaded. */
export function CardsSkeleton({ cards = 5 }: Readonly<{ cards?: number }>) {
  return (
    <div className="w-full px-4">
      <Skeleton className="h-11 w-full max-w-xl rounded-lg" />
      <div className="mt-4 grid gap-3">
        {Array.from({ length: cards }, (_, index) => (
          <Skeleton key={index} className="h-48 rounded-xl" />
        ))}
      </div>
    </div>
  )
}
