import { Suspense } from "react"
import { AddMembershipButton } from "./add-membership-button"
import { TableSkeleton } from "@/components/table-skeleton"
import { MembershipTableSection } from "./table-section"
import { SectionCards } from "./section-cards"
import { Skeleton } from "@/components/ui/skeleton"
import { PageTitle } from "@/components/page-title"

export default async function MembershipsPage({
    searchParams,
}: Readonly<{ searchParams?: Promise<Record<string, string | string[] | undefined>> }>) {
    const resolvedSearchParams = await searchParams

    return (
        <div className="w-full py-6">
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 px-4 mb-8">
                <PageTitle>Memberships</PageTitle>
                <AddMembershipButton />
            </div>
            <Suspense
                fallback={
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-4 mb-6">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="h-36 w-full rounded-xl" />
                        ))}
                    </div>
                }
            >
                <SectionCards searchParams={resolvedSearchParams} />
            </Suspense>
            <Suspense fallback={<TableSkeleton rows={10} columns={7} />}>
                <MembershipTableSection searchParams={resolvedSearchParams} />
            </Suspense>
        </div>
    )
}
