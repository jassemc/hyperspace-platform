import { Skeleton } from "@/components/ui/skeleton"

export function CalendarSkeleton() {
  return (
    <div className="mx-4">
      <Skeleton className="mb-4 h-10 w-72 max-w-full" />
      <Skeleton className="h-[30rem] w-full rounded-xl" />
    </div>
  )
}
