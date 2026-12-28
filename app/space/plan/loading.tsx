import { CardsSkeleton } from "@/components/cards-skeleton"
import { ListPageLoading } from "@/components/list-page"

export default function Loading() {
  return <ListPageLoading skeleton={<CardsSkeleton />} />
}
