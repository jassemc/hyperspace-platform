import { getMember } from "@/lib/service";
import type { MemberDetailsDto } from "@/lib/service/HsService";
import { RecordFailed } from "@/components/record/record-header";
import { loadRecord } from "@/lib/auth/load-or-null";
import { primaryTimeZone } from "@/lib/locations";
import { firstParam } from "@/lib/search-params";
import { isMemberTab, type MemberTab } from "./member-route";
import { MemberTabs } from "./member-tabs";
import { MemberHeader } from "./member-header";
import { tabCounts } from "@/components/record/tab-counts";
import { OverviewTab } from "./overview-tab";
import { MembershipsTab } from "./memberships-tab";
import { PassesTab } from "./passes-tab";
import { BookingsTab } from "./bookings-tab";
import { CheckinsTab } from "./checkins-tab";
import { CreditsTab } from "./credits-tab";
import { ChargesTab } from "./charges-tab";
import { InvoicesTab } from "./invoices-tab";

export default async function MemberDetailsPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const requested = firstParam(resolvedSearchParams?.tab);
  const activeTab: MemberTab = isMemberTab(requested) ? requested : "overview";

  // One request: the member row plus every Overview block (spec §0).
  const [member, timeZone] = await Promise.all([
    loadRecord("member", getMember(id) as Promise<MemberDetailsDto>),
    primaryTimeZone(),
  ]);
  if (!member) return <RecordFailed what="person" />;

  return (
    <div className="w-full">
      <MemberHeader member={member} timeZone={timeZone} />

      <div className="min-w-0">
        <MemberTabs activeTab={activeTab} counts={tabCounts(member)}>
          {activeTab === "overview" && <OverviewTab member={member} />}
          {activeTab === "memberships" && (
            <MembershipsTab
              member={member}
              searchParams={resolvedSearchParams}
            />
          )}
          {activeTab === "passes" && (
            <PassesTab member={member} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "bookings" && (
            <BookingsTab member={member} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "checkins" && (
            <CheckinsTab member={member} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "credits" && (
            <CreditsTab member={member} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "charges" && (
            <ChargesTab member={member} searchParams={resolvedSearchParams} />
          )}
          {activeTab === "invoices" && (
            <InvoicesTab member={member} searchParams={resolvedSearchParams} />
          )}
        </MemberTabs>
      </div>
    </div>
  );
}
