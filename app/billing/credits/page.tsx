import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddCreditButton } from "./add-credit-button"
import { CreditTableSection } from "./table-section"

export default function CreditsPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Credits" action={<AddCreditButton />}>
      <CreditTableSection searchParams={searchParams} />
    </ListPage>
  )
}
