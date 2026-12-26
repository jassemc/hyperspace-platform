import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddDiscountButton } from "./add-discount-button"
import { DiscountTableSection } from "./table-section"

export default function BillingDiscountsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Discounts" action={<AddDiscountButton />}>
      <DiscountTableSection searchParams={searchParams} />
    </ListPage>
  )
}
