import { ListPage } from "@/components/list-page"
import type { ListPageProps } from "@/lib/search-params"
import { AddInvoiceButton } from "./add-invoice-button"
import { InvoiceTableSection } from "./table-section"

export default function InvoicesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage title="Invoices" action={<AddInvoiceButton />}>
      <InvoiceTableSection searchParams={searchParams} />
    </ListPage>
  )
}
