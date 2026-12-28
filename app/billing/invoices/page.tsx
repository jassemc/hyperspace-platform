import { ListPage } from "@/components/list-page"
import { ListSearch } from "@/components/list-search"
import type { ListPageProps } from "@/lib/search-params"
import { AddInvoiceButton } from "./add-invoice-button"
import { InvoiceTableSection } from "./table-section"

export default function InvoicesPage({ searchParams }: Readonly<ListPageProps>) {
  return (
    <ListPage
      title="Invoices"
      action={
        <>
          <ListSearch placeholder="Find a number or customer" className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />
          <AddInvoiceButton />
        </>
      }
    >
      <InvoiceTableSection searchParams={searchParams} />
    </ListPage>
  )
}
