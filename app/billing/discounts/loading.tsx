import { ListPageLoading } from "@/components/list-page"
import { Skeleton } from "@/components/ui/skeleton"

export default function DiscountsLoading() {
  return (
    <div className="pt-2">
      <div className="mx-4 flex h-11 items-center gap-6 border-b">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-20" />
      </div>
      <ListPageLoading />
    </div>
  )
}
