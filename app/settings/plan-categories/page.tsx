import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddPlanCategoryButton } from "./add-plan-category-button"
import { PlanCategoryTableSection } from "./table-section"

export default function PlanCategoriesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Plan categories" action={<AddPlanCategoryButton />}>
      <PlanCategoryTableSection searchParams={searchParams} />
    </ListPage>
  )
}
