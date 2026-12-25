import { Suspense } from "react"
import { AddChargeButton } from "./add-charge-button"
import { TableSkeleton } from "@/components/table-skeleton"
import { ChargeTableSection } from "./table-section"
import { SectionCards } from "./section-cards"
import { PageTitle } from "@/components/page-title"

export default async function ChargesPage({
    searchParams,
}: Readonly<{ searchParams?: Promise<Record<string, string | string[] | undefined>> }>) {
    const resolvedSearchParams = await searchParams

    return (
        <div className="w-full py-6">
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 px-4 mb-8">
                <PageTitle>Charges</PageTitle>
                <AddChargeButton />
            </div>
            <SectionCards />
            <Suspense fallback={<TableSkeleton rows={10} columns={7} />}>
                <ChargeTableSection searchParams={resolvedSearchParams} />
            </Suspense>
        </div>
    )
}
