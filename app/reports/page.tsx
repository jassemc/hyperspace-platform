import type { Metadata } from "next"
import { Suspense, type ReactNode } from "react"
import { SectionTitle } from "@/app/today/section"
import { PageTitle } from "@/components/page-title"
import { Skeleton } from "@/components/ui/skeleton"
import { currentRole } from "@/lib/auth/role"
import { BookingCards } from "./booking-cards"
import { LeadCards } from "./lead-cards"
import { MemberCards } from "./member-cards"
import { MembershipCards } from "./membership-cards"
import { MembershipSection } from "./membership-section"
import { OccupancySection } from "./occupancy-section"
import { RevenueSection } from "./revenue-section"
import { RunningCostsSection } from "./running-costs-section"

export const metadata: Metadata = { title: "Reports" }

const Loading = () => (
  <div className="px-4">
    <Skeleton className="h-40 w-full" />
  </div>
)

function Cards({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section>
      <div className="px-4 pb-3">
        <SectionTitle>{title}</SectionTitle>
      </div>
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </section>
  )
}

export default async function ReportsPage() {
  const role = await currentRole()

  return (
    <div className="w-full py-6">
      <div className="px-4 pt-4 pb-10">
        <PageTitle>Reports</PageTitle>
      </div>
      {role === "admin" ? (
        <div className="space-y-10">
          <Suspense fallback={<Loading />}>
            <RevenueSection />
          </Suspense>
          <Suspense fallback={<Loading />}>
            <RunningCostsSection />
          </Suspense>
          <Cards title="Bookings">
            <BookingCards />
          </Cards>
          <Cards title="Opportunities">
            <LeadCards />
          </Cards>
          <Cards title="Members">
            <MemberCards />
          </Cards>
          <Cards title="Memberships">
            <MembershipCards />
          </Cards>
          <Suspense fallback={<Loading />}>
            <MembershipSection />
          </Suspense>
          <Suspense fallback={<Loading />}>
            <OccupancySection />
          </Suspense>
        </div>
      ) : (
        <p className="max-w-prose px-4 text-lg">
          {role === "staff"
            ? "Only admins can open Reports. Ask an admin if you need a figure from here."
            : "Your account could not be checked, so Reports stays closed. Reload to try again."}
        </p>
      )}
    </div>
  )
}
