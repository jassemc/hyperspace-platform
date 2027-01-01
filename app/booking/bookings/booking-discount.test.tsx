import type { ComponentProps } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import type { NativeSelect } from "@/components/ui/native-select"
import type { VoucherField } from "@/components/form/voucher-field"
import type { DiscountDto, ResourceDto, VoucherDto } from "@/lib/service/HsService"
import { BookingDiscount } from "./booking-discount"
import type { BookingChoice } from "./discount-lookup"

vi.mock("@/lib/service", () => ({}))

// Nobody clicks here, so both controls hand over what they would call.
const { drawn } = vi.hoisted(() => ({ drawn: { select: null as unknown, code: null as unknown } }))
vi.mock("@/components/ui/native-select", () => ({
  NativeSelect: (props: ComponentProps<typeof NativeSelect>) => {
    drawn.select = props
    return <select defaultValue={props.value} disabled={props.disabled}>{props.children}</select>
  },
}))
vi.mock("@/components/form/voucher-field", () => ({
  VoucherField: (props: ComponentProps<typeof VoucherField>) => {
    drawn.code = props
    return <i>code field</i>
  },
}))

const room = { rates: [{ id: "r-1" }], resourceType: { bookingMode: "hourly" } } as unknown as ResourceDto
const ten = { id: "d-10", code: "TEN", kind: "resource_rate", percentOff: 10, appliesToAll: true, resourceRateIds: [] } as unknown as DiscountDto
const voucher = {
  id: "v-1", code: "K7PM-4XQ2", discountCode: "2FREEHOURS", kind: "resource_rate", freeCount: 2, freeUnit: "hour", scope: { all: true, ids: [] },
} as unknown as VoucherDto
const held: BookingChoice = { voucherCode: "K7PM-4XQ2", title: "2FREEHOURS", detail: "Voucher K7PM-4XQ2" }

function draw(over: Partial<ComponentProps<typeof BookingDiscount>> = {}) {
  const onChange = vi.fn()
  const html = renderToStaticMarkup(
    <BookingDiscount room={room} offered={[ten]} loading={false} failed={false} value={null} onChange={onChange} {...over} />
  )
  return { html, onChange, select: drawn.select as ComponentProps<typeof NativeSelect>, code: drawn.code as ComponentProps<typeof VoucherField> }
}
const choose = (select: ComponentProps<typeof NativeSelect>, value: string) => select.onChange?.({ target: { value } } as never)

describe("BookingDiscount", () => {
  it("puts a chosen discount in the place of the voucher, and the reverse", () => {
    const { select, onChange } = draw({ value: held })
    choose(select, "d-10")
    expect(onChange).toHaveBeenLastCalledWith({ discountId: "d-10", code: "TEN" })
    const other = draw({ value: { discountId: "d-10", code: "TEN" } })
    expect(other.code.onFound(voucher)).toBe(true)
    expect(other.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ voucherCode: "K7PM-4XQ2" }))
  })

  it("posts the one that is chosen, also while the room is not loaded and the list cannot be used", () => {
    expect(draw({ value: held }).html).toContain('name="voucherCode" value="K7PM-4XQ2"')
    expect(draw({ value: held }).html).toContain('name="discountId" value=""')
    expect(draw({ value: { discountId: "d-10", code: "TEN" }, room: undefined, offered: [] }).html).toContain('name="discountId" value="d-10"')
  })

  it("says beside the voucher that it does not fit another room", () => {
    expect(draw({ value: held, problem: "Voucher K7PM-4XQ2 is not for this room." }).html).toContain("Voucher K7PM-4XQ2 is not for this room.")
  })

  it("takes no voucher for a waiting booking", () => {
    expect(draw().html).toContain("code field")
    const { html } = draw({ waiting: true })
    expect(html).not.toContain("code field")
    expect(html).toContain("A voucher is used when you confirm the booking.")
  })

  it("refuses a code that is not for this room, and leaves the choice alone", () => {
    const { code, onChange } = draw()
    expect(code.onFound({ ...voucher, freeUnit: "day" } as VoucherDto)).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("does not refuse the voucher of this booking, which counts as used", () => {
    const { code, onChange } = draw({ held: "K7PM-4XQ2" })
    expect(code.reusable).toEqual(["K7PM-4XQ2"])
    expect(code.onFound({ ...voucher, scope: { all: false, ids: ["r-9"] } } as VoucherDto)).toBe(true)
    expect(onChange).toHaveBeenCalled()
  })

  it("keeps the discount of a booking that is offered no more", () => {
    const kept = { discountId: "d-5", code: "LOYAL5", percentOff: 5, amountOffHt: null }
    expect(draw({ value: { discountId: "d-5", code: "LOYAL5" }, kept }).html).toContain("LOYAL5, 5% (no longer offered)")
  })
})
