import { Skeleton } from "@/components/ui/skeleton"

/** A details page before its record is there: the header, the blue card, the lists. */
export function RecordLoading() {
  return (
    <>
      <div className="px-4 pt-2 pb-5">
        <div className="flex items-center gap-3 md:gap-5">
          <Skeleton className="h-14 w-12 shrink-0 md:h-20 md:w-17.5" />
          <Skeleton className="h-8 w-48 max-w-full md:h-12 md:w-72" />
        </div>
        <Skeleton className="mt-4 h-6 w-full max-w-xl md:mt-3 md:ml-22.5" />
      </div>
      <div className="mx-4 h-44 rounded-xl bg-primary" />
      <div className="grid gap-x-13 gap-y-9 px-4 pt-8 xl:grid-cols-[3fr_2fr]">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </>
  )
}
