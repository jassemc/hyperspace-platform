import type { Metadata } from "next"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { AutoRefresh } from "./auto-refresh"
import { InTheSpace } from "./in-the-space"
import { RoomsToday } from "./rooms-today"
import { Money } from "./money"
import { AlsoWaiting } from "./also-waiting"
import { ExpectedToday } from "./expected-today"
import { Tomorrow } from "./tomorrow"
import { WaitingForms } from "./waiting-actions"
import { RecordCards } from "@/components/record/record-section"

export const metadata: Metadata = { title: "Today" }

function ListSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-56" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  )
}

export default function TodayPage() {
  return (
    <>
      <AutoRefresh />
      <Suspense fallback={<div className="h-96 bg-primary" />}>
        <RoomsToday />
      </Suspense>
      {/* A phone shows the people first, then what is waiting, then the money. */}
      <div className="flex flex-col">
        <div className="max-md:order-last">
          {/* Empty until the role is known: staff must not see figures come and go. */}
          <Suspense fallback={null}>
            <Money />
          </Suspense>
        </div>
        <div className="flex flex-wrap items-start gap-4 px-4 pt-8 pb-6 md:px-8">
          <WaitingForms>
            <RecordCards className="min-w-0 flex-[3_1_26rem] [&_h2]:text-lg [&_h2]:font-bold max-md:order-last max-md:basis-full">
              <Suspense fallback={<ListSkeleton />}>
                <AlsoWaiting />
              </Suspense>
            </RecordCards>
          </WaitingForms>
          <RecordCards className="min-w-0 flex-[2_1_19rem] [&_h2]:text-lg [&_h2]:font-bold max-md:basis-full">
            <Suspense fallback={<ListSkeleton />}>
              <ExpectedToday />
            </Suspense>
            <Suspense fallback={<ListSkeleton />}>
              <InTheSpace />
            </Suspense>
          </RecordCards>
        </div>
      </div>
      <Suspense fallback={null}>
        <Tomorrow />
      </Suspense>
    </>
  )
}
