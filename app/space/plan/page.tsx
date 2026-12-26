import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddPlanButton } from "./add-plan-button"
import { PlanTableSection } from "./table-section"

export default function SpacePlanPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Plans" action={<AddPlanButton />}>
      <PlanTableSection searchParams={searchParams} />
    </ListPage>
  )
}
