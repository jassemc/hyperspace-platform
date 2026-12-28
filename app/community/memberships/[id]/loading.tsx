import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <>
      <div className="flex items-center gap-6 px-4 pt-2 pb-6">
        <div className="space-y-3">
          <Skeleton className="h-12 w-72 max-w-full" />
          <Skeleton className="h-5 w-56" />
        </div>
      </div>
      <div className="mx-4 h-44 rounded-xl bg-primary" />
      <div className="grid gap-x-13 gap-y-9 px-4 pt-8 xl:grid-cols-[3fr_2fr]">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </>
  )
}
