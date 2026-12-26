import { getMember } from "@/lib/service";
import type { MemberDetailsDto } from "@/lib/service/HsService";
import { PersonHexagon } from "@/components/hexagon";
import { longDate, splitName } from "@/components/record/account";
import { RecordFailed, RecordHeader } from "@/components/record/record-header";
import { loadRecord } from "@/lib/auth/load-or-null";
import { businessToday, dayKey, formatTimeOfDay } from "@/lib/format";
import { primaryTimeZone } from "@/lib/locations";
import { firstParam } from "@/lib/search-params";
import { isMemberTab, type MemberTab } from "./member-route";
import { MemberTabs, type MemberTabCounts } from "./member-tabs";
import { MEMBER_STATUS_LABELS } from "../member-status";
import { MemberActions } from "./member-actions";
import { OverviewTab } from "./overview-tab";
import { MembershipsTab } from "./memberships-tab";
import { BookingsTab } from "./bookings-tab";
import { CheckinsTab } from "./checkins-tab";
import { CreditsTab } from "./credits-tab";
import { ChargesTab } from "./charges-tab";
import { InvoicesTab } from "./invoices-tab";

/** The clock time, with the day in front when they came in before today. */
function onSiteSince(at: string, timeZone: string): string {
  const today = businessToday(timeZone);
  const day = dayKey(at, timeZone);
  const time = formatTimeOfDay(at, timeZone);
  return day === today ? time : `${longDate(day, today)}, ${time}`;
}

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
  if (!member) return <RecordFailed what="member" />;
  const [first, rest] = splitName(member.fullName);
  const { onSite } = member.checkins;

  // What each tab holds, so staff know where to look before clicking.
  const counts: MemberTabCounts = {
    memberships: member.memberships.total,
    bookings: member.bookings.upcoming,
    checkins: member.checkins.total,
    credits: member.credits.recent.length,
    charges: member.charges.uninvoiced,
    invoices: member.invoices.open,
  };

  return (
    <div className="w-full">
      <RecordHeader
        visual={<PersonHexagon name={member.fullName} className="h-24 w-21 text-[1.875rem]" />}
        title={first}
        light={rest}
        actions={<MemberActions member={member} />}
      >
        <p>
          {MEMBER_STATUS_LABELS[member.status]}
          {member.statusOverride && " (set by staff)"}
          {onSite &&
            `, in the space since ${onSiteSince(onSite.checkedInAt, timeZone)}`}
          .{member.phone && ` Phone ${member.phone}`}
        </p>
      </RecordHeader>

      <div className="min-w-0">
        <MemberTabs activeTab={activeTab} counts={counts}>
          {activeTab === "overview" && <OverviewTab member={member} />}
          {activeTab === "memberships" && (
            <MembershipsTab
              member={member}
              searchParams={resolvedSearchParams}
            />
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
