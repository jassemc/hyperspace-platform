import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { CopyId } from "@/components/details-dialog-parts"
import { creditsLeft, cycleWords, lastDay, longDate, sentence, termLine } from "@/components/record/account"
import { AccountBand, BandItem, CreditItems } from "@/components/record/account-band"
import { RecordFailed, RecordHeader } from "@/components/record/record-header"
import { Fact, Facts, Nothing, RecordRow, RecordRows, RecordSection } from "@/components/record/record-section"
import { loadOrNull, loadRecord } from "@/lib/auth/load-or-null"
import { benefitLabel } from "@/lib/benefits"
import { businessToday, dayKey, formatPriceHt, formatVatRate, priceTtc } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getCreditBalances, getListMembershipPauses, getMembership } from "@/lib/service"
import type { CreditBalancesDto, MembershipDto, MembershipPauseDto } from "@/lib/service/HsService"
import { membershipSnapshot, type MembershipSnapshot } from "../membership-snapshot"
import { MEMBERSHIP_STATUS_LABELS } from "../membership-status"
import { membershipValue, type MembershipValue } from "../membership-value"
import { MembershipActions, MembershipAssignments } from "./membership-actions"

export default async function MembershipPage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params
  const membership = await loadRecord("membership", getMembership(id) as Promise<MembershipDto>)
  if (!membership) return <RecordFailed what="membership" />

  const [timeZone, balances, pauses] = await Promise.all([
    primaryTimeZone(),
    loadOrNull("credits", getCreditBalances({ membershipId: id }) as Promise<CreditBalancesDto>),
    loadOrNull("pauses", getListMembershipPauses(id) as Promise<MembershipPauseDto[]>),
  ])
  const today = businessToday(timeZone)
  const snapshot = membershipSnapshot(membership)
  const value = membershipValue(membership)
  const customer = membership.company?.name ?? membership.member?.fullName

  return (
    <>
      <RecordHeader
        title={membership.name}
        light={customer}
        actions={<MembershipActions membership={membership} />}
      >
        <p>
          {MEMBERSHIP_STATUS_LABELS[membership.status]}. Held by <Customer membership={membership} />, billed to the{" "}
          {membership.billTo}.
        </p>
      </RecordHeader>

      <AccountBand>
        <BandItem
          label="Price"
          value={value.planListHt === null ? "Unknown" : formatPriceHt(value.totalHt)}
          light={value.planListHt === null ? undefined : cycleWords(snapshot.plan?.cycleMonths)}
        >
          <p>{value.planListHt === null ? "The plan's terms were not recorded." : "Before tax"}</p>
          {value.discount && value.discountHt !== 0 && (
            <p>
              {formatPriceHt(-value.discountHt)} off with {value.discount.code}
            </p>
          )}
        </BandItem>
        <BandItem label="Term" value={termLine(membership, today)}>
          {membership.status === "pending" ? "Not started yet" : `Started ${longDate(membership.startsAt, today)}`}
        </BandItem>
        {balances ? (
          <CreditItems credits={creditsLeft(balances.memberships, [membership])} today={today} timeZone={timeZone} />
        ) : (
          <BandItem label="Credits" value="Unknown">
            Could not load the credits. Reload to try again.
          </BandItem>
        )}
      </AccountBand>

      <div className="flex flex-wrap gap-x-13 gap-y-9 px-4 pt-8 pb-11">
        <div className="min-w-0 flex-[3_1_26rem] space-y-9 max-md:basis-full">
          <Price value={value} snapshot={snapshot} />
          <MembershipAssignments membership={membership} />
          <Pauses pauses={pauses} today={today} />
        </div>
        <div className="min-w-0 flex-[2_1_19rem] space-y-9 max-md:basis-full">
          <RecordSection title="Included">
            {snapshot.benefits.length === 0 ? (
              <Nothing>{snapshot.plan ? "This plan grants no benefits." : "Not recorded."}</Nothing>
            ) : (
              <RecordRows>
                {snapshot.benefits.map((benefit, index) => (
                  // Snapshot benefits carry no id of their own, and the list does not reorder.
                  <li key={index} className="border-b py-2.5">
                    {benefitLabel(benefit)}
                  </li>
                ))}
              </RecordRows>
            )}
          </RecordSection>
          <PlanTerms membership={membership} snapshot={snapshot} today={today} timeZone={timeZone} />
          {membership.notes && (
            <RecordSection title="Notes">
              <p className="whitespace-pre-wrap wrap-anywhere">{membership.notes}</p>
            </RecordSection>
          )}
        </div>
      </div>
    </>
  )
}

function Customer({ membership: { company, member } }: Readonly<{ membership: MembershipDto }>) {
  const link = "font-semibold text-primary hover:underline"
  if (company) {
    const holder = (
      <Link href={companyPath(company.id)} prefetch={false} className={link}>
        {company.name}
      </Link>
    )
    // A seat the company pays for one of its people names them both.
    return member ? (
      <>
        {holder} for{" "}
        <Link href={memberPath(member.id)} prefetch={false} className={link}>
          {member.fullName}
        </Link>
      </>
    ) : (
      holder
    )
  }
  if (member) {
    return (
      <Link href={memberPath(member.id)} prefetch={false} className={link}>
        {member.fullName}
      </Link>
    )
  }
  return <>nobody</>
}

/**
 * The contract this membership runs on, not the catalog plan, which may since
 * have been repriced. Plan and extras are at list price and the discount is its
 * own line, the way the API bills them each cycle.
 */
function Price({ value, snapshot }: Readonly<{ value: MembershipValue; snapshot: MembershipSnapshot }>) {
  if (value.planListHt === null) {
    return (
      <RecordSection title="What it costs">
        <Nothing>Unknown. The plan&apos;s price was not recorded with this membership.</Nothing>
      </RecordSection>
    )
  }
  const withTax = (priceHt: number, rate: number | null | undefined) =>
    rate != null && (
      <span className="block text-muted-foreground">
        {formatPriceHt(priceTtc(priceHt, rate))} with {formatVatRate(rate)} VAT
      </span>
    )
  return (
    <RecordSection title="What it costs">
      <Facts>
        <Fact label={snapshot.plan?.name || "Plan"}>
          {formatPriceHt(value.planListHt)}
          {withTax(value.planListHt, snapshot.plan?.vatRate)}
        </Fact>
        {value.extras.map((extra) => (
          <Fact key={extra.extraId} label={extra.name}>
            {formatPriceHt(extra.priceHt)}
            {withTax(extra.priceHt, extra.vatRate)}
            {extra.deposit ? (
              <span className="block text-muted-foreground">{formatPriceHt(extra.deposit)} deposit</span>
            ) : null}
          </Fact>
        ))}
        {value.discount && (
          <Fact label={`Discount ${value.discount.code}, ${formatDiscountValue(value.discount)}`}>
            {formatPriceHt(value.discountHt)}
          </Fact>
        )}
        <Fact strong label={`Total before tax, ${cycleWords(snapshot.plan?.cycleMonths)}`}>
          {formatPriceHt(value.totalHt)}
        </Fact>
      </Facts>
      {snapshot.extras.length === 0 && <Nothing>No extras.</Nothing>}
    </RecordSection>
  )
}

function Pauses({ pauses, today }: Readonly<{ pauses: MembershipPauseDto[] | null; today: string }>) {
  if (pauses?.length === 0) return null
  return (
    <RecordSection title="Pauses">
      {pauses === null ? (
        <p className="py-2 text-destructive">Could not load this list. Reload to try again.</p>
      ) : (
        <RecordRows>
          {pauses.map((pause) => (
            <RecordRow
              key={pause.id}
              title={`${longDate(pause.startsAt, today)} to ${pause.endsAt ? longDate(lastDay(pause.endsAt), today) : "further notice"}`}
              detail={pause.reason}
            />
          ))}
        </RecordRows>
      )}
    </RecordSection>
  )
}

/** Zero is none; a term the plan was sold without recording is not. */
function orNone(value: number | null | undefined, words: (value: number) => string): string {
  if (value == null) return "Not recorded"
  return value === 0 ? "None" : words(value)
}

function PlanTerms({
  membership,
  snapshot,
  today,
  timeZone,
}: Readonly<{ membership: MembershipDto; snapshot: MembershipSnapshot; today: string; timeZone: string }>) {
  const { plan, snapshotAt } = snapshot
  return (
    <RecordSection title="Plan terms">
      <Facts>
        {membership.plan?.name && (
          <Fact label="Plan in the catalog">
            <Link href="/space/plan" prefetch={false} className="text-primary hover:underline">
              {membership.plan.name}
            </Link>
          </Fact>
        )}
        {plan?.kind && <Fact label="Kind">{sentence(plan.kind)}</Fact>}
        {plan && (
          <>
            <Fact label="Deposit">{orNone(plan.deposit, formatPriceHt)}</Fact>
            <Fact label="Setup fee">{orNone(plan.setupFee, formatPriceHt)}</Fact>
            <Fact label="Cancellation notice">{orNone(plan.cancellationDays, (days) => `${days} days`)}</Fact>
          </>
        )}
        {membership.cancelledAt && <Fact label="Cancelled">{longDate(membership.cancelledAt, today)}</Fact>}
        {snapshotAt && <Fact label="Terms agreed">{longDate(dayKey(snapshotAt, timeZone), today)}</Fact>}
        <Fact label="Added">{longDate(dayKey(membership.createdAt, timeZone), today)}</Fact>
        <Fact label="Changed">{longDate(dayKey(membership.updatedAt, timeZone), today)}</Fact>
        <Fact label="ID">
          <CopyId id={membership.id} label="Membership" />
        </Fact>
      </Facts>
    </RecordSection>
  )
}
