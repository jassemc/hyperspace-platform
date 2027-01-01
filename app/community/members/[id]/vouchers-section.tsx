import Link from "next/link"
import { voucherState, voucherUse } from "@/app/billing/discounts/voucher-meta"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { Nothing, RecordRow, RecordRows, RecordSection, SeeAll } from "@/components/record/record-section"
import { StatusTag } from "@/components/status-tag"
import { formatCalendarDate } from "@/lib/format"
import type { VoucherDto } from "@/lib/service/HsService"

/** The newest vouchers given to this person. `results` is null when they could not be loaded. */
export function VouchersSection({
  vouchers: { results, total },
  name,
}: Readonly<{ vouchers: { results: VoucherDto[] | null; total: number }; name: string }>) {
  if (results?.length === 0) return null
  const all = `/billing/discounts?${new URLSearchParams({ tab: "vouchers", name })}`
  return (
    <RecordSection title="Vouchers" aside={results && total > results.length && <SeeAll href={all}>See all {total}</SeeAll>}>
      {results ? (
        <RecordRows>
          {results.map((voucher) => (
            <VoucherRow key={voucher.id} voucher={voucher} />
          ))}
        </RecordRows>
      ) : (
        <Nothing>The vouchers could not be loaded. Reload to try again.</Nothing>
      )}
    </RecordSection>
  )
}

function VoucherRow({ voucher }: Readonly<{ voucher: VoucherDto }>) {
  const { label, tone } = voucherState(voucher)
  const use = voucherUse(voucher)
  const until = voucher.state === "open" && voucher.validUntil && `until ${formatCalendarDate(voucher.validUntil)}`
  return (
    <RecordRow
      title={voucher.code}
      detail={
        <>
          {[voucher.discountCode, formatDiscountValue(voucher), until].filter(Boolean).join(", ")}
          {use && (
            <Link href={use.href} prefetch={false} className="block font-bold text-primary hover:underline">
              {use.label}
            </Link>
          )}
        </>
      }
      aside={
        <StatusTag tone={tone} className="px-2 text-xs">
          {label}
        </StatusTag>
      }
    />
  )
}
