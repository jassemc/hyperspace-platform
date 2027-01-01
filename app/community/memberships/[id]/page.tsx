import type { ReactNode } from "react"
import Link from "next/link"
import { calledOff, creditsLeft, cycleWords, lastDay, longDate, membershipPeriodWords, sentence, termLine } from "@/components/record/account"
import { AccountBand, BandItem, CreditItems } from "@/components/record/account-band"
import { RecordFailed } from "@/components/record/record-header"
import { Fact, Facts, Nothing, RecordCards, RecordRow, RecordRows, RecordSection } from "@/components/record/record-section"
import { loadOrNull, loadRecord } from "@/lib/auth/load-or-null"
import { benefitLabel } from "@/lib/benefits"
import { PricePair } from "@/components/price-pair"
import { businessToday, dayKey, formatHt, formatHtAsTtc, formatTtc, priceTtc } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getCreditBalances, getListMembershipPauses, getMembership } from "@/lib/service"
import type { CreditBalancesDto, MembershipDto, MembershipPauseDto } from "@/lib/service/HsService"
import { depositHeld } from "../deposit-return"
import { dueRenewal, renewalWords } from "../membership-dates"
import { membershipSnapshot, type MembershipSnapshot } from "../membership-snapshot"
import { codesOf, membershipValue, type MembershipValue } from "../membership-value"
import { plannedDiscounts } from "../plan-change"
import { DiscountsSection } from "./discounts-section"
import { MembershipAssignments } from "./membership-actions"
import { MembershipHeader } from "./membership-header"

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

  return (
    <>
      <MembershipHeader membership={membership} timeZone={timeZone} />

      <AccountBand>
        <BandItem
          label="Price"
          value={formatTtc(value.totalTtc)}
          light={membershipPeriodWords(membership)}
        >
          <p>{formatHt(value.totalHt)}</p>
          {value.discounts.length > 0 && value.discountHt !== 0 && (
            <p>
              {formatTtc(-value.discountTtc)} off with {codesOf(value.discounts)}
            </p>
          )}
        </BandItem>
        <BandItem label="Term" value={termLine(membership, today)}>
          <p>
            {calledOff(membership)
              ? `Was to start ${longDate(membership.startsAt, today)}`
              : membership.status === "pending"
                ? "Not started yet"
                : `Started ${longDate(membership.startsAt, today)}`}
          </p>
          {membership.nextRenewalAt && (
            <>
              <p>{dueRenewal(membership, today) ?? `Next renewal ${longDate(membership.nextRenewalAt, today)}`}</p>
              <p>{renewalWords(membership)}</p>
            </>
          )}
          {membership.plannedChange && (
            <p>
              Then {!membership.plannedChange.priceOnly && `${membership.plannedChange.planName}, `}
              {formatTtc(membership.plannedChange.cycleNetTtc)}{" "}
              {cycleWords(membership.plannedChange.cycleMonths)}
            </p>
          )}
          {plannedDiscounts(membership).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </BandItem>
        {balances ? (
          <CreditItems credits={creditsLeft(balances.memberships, [membership])} today={today} timeZone={timeZone} />
        ) : (
          <BandItem label="Credits" value="Unknown">
            Could not load the credits. Reload to try again.
          </BandItem>
        )}
      </AccountBand>

      <div className="flex flex-wrap items-start gap-4 px-4 pt-6 pb-11">
        <RecordCards className="min-w-0 flex-[3_1_26rem] max-md:basis-full">
          <Price value={value} snapshot={snapshot} paid={membershipPeriodWords(membership)} />
          <DiscountsSection membership={membership} today={today} />
          <MembershipAssignments membership={membership} />
          <Pauses pauses={pauses} today={today} />
        </RecordCards>
        <RecordCards className="min-w-0 flex-[2_1_19rem] max-md:basis-full">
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
              <p className="pb-3 whitespace-pre-wrap wrap-anywhere">{membership.notes}</p>
            </RecordSection>
          )}
        </RecordCards>
      </div>
    </>
  )
}

/**
 * The contract this membership runs on, not the catalog plan, which may since
 * have been repriced. Plan and extras are at list price, and what the discounts
 * that last take off together is its own line, the way the API adds them up.
 */
function Price({ value, snapshot, paid }: Readonly<{ value: MembershipValue; snapshot: MembershipSnapshot; paid: string }>) {
  return (
    <RecordSection title="What it costs">
      <Facts>
        <Fact label={snapshot.plan?.name || "Plan"}>
          <PricePair ttc={value.planListTtc} ht={value.planListHt} />
        </Fact>
        {value.extras.map((extra) => (
          <Fact key={extra.extraId} label={extra.name}>
            <PricePair ttc={priceTtc(extra.priceHt, extra.vatRate)} ht={extra.priceHt} />
            {extra.deposit ? (
              <span className="block text-muted-foreground">{formatHtAsTtc(extra.deposit, extra.vatRate)} deposit</span>
            ) : null}
          </Fact>
        ))}
        {value.discounts.length > 0 && (
          <Fact label={`${value.discounts.length === 1 ? "Discount" : "Discounts"} ${codesOf(value.discounts)}`}>
            <PricePair ttc={value.discountTtc} ht={value.discountHt} className="whitespace-nowrap" />
          </Fact>
        )}
        <Fact strong label={`Total, ${paid}`}>
          <PricePair ttc={value.totalTtc} ht={value.totalHt} />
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
function orNone(value: number | null | undefined, words: (value: number) => ReactNode): ReactNode {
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
  const held = depositHeld(membership)
  // Kept since before the rate was, a term can only be told without VAT.
  const both = (ht: number) => (plan?.vatRate == null ? formatHt(ht) : <PricePair ttc={priceTtc(ht, plan.vatRate)} ht={ht} />)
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
            <Fact label="Deposit">{orNone(plan.deposit, both)}</Fact>
            {held > 0 && <Fact label="Deposit held"><PricePair ttc={membership.depositHeldTtc ?? held} ht={held} /></Fact>}
            <Fact label="Setup fee">{orNone(plan.setupFee, both)}</Fact>
            <Fact label="Cancellation notice">{orNone(plan.cancellationDays, (days) => `${days} days`)}</Fact>
          </>
        )}
        {snapshotAt && <Fact label="Terms agreed">{longDate(dayKey(snapshotAt, timeZone), today)}</Fact>}
        <Fact label="Changed">{longDate(dayKey(membership.updatedAt, timeZone), today)}</Fact>
      </Facts>
    </RecordSection>
  )
}
