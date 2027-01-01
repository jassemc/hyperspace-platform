import type { ComponentProps } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import type { DiscountDto, VoucherDto } from "@/lib/service/HsService"
import type { AddList } from "./add-list"
import { DiscountsField, type ChosenDiscount } from "./discounts-field"

vi.mock("@/lib/service", () => ({}))

// Nobody clicks here, so the list hands over what its buttons would call.
const { list } = vi.hoisted(() => ({ list: { props: null as unknown } }))
vi.mock("./add-list", async (original) => {
  const real = await original<typeof import("./add-list")>()
  return {
    ...real,
    AddList: (props: ComponentProps<typeof AddList>) => {
      list.props = props
      return <real.AddList {...props} />
    },
  }
})

const discount = (code: string, over: Partial<DiscountDto> = {}) =>
  ({ id: code.toLowerCase(), code, name: `The ${code}`, kind: "plan", percentOff: 20, combinable: true, ...over }) as DiscountDto
const offered = [
  discount("STUDENT"),
  discount("LAUNCH", { durationCycles: 3 }),
  discount("FREEWEEK", { percentOff: null, freeCount: 1, freeUnit: "week" }),
  discount("ROOM10", { kind: "resource_rate", percentOff: 10 }),
]
const chosen = (...codes: string[]): ChosenDiscount[] => codes.map((code) => ({ discountId: code.toLowerCase(), lastDay: "" }))

function field(value: ChosenDiscount[], over: Partial<ComponentProps<typeof DiscountsField>> = {}) {
  const onChange = vi.fn()
  const html = renderToStaticMarkup(<DiscountsField offered={offered} value={value} onChange={onChange} message={null} {...over} />)
  return { html, onChange, props: list.props as ComponentProps<typeof AddList> }
}
const voucher = (over: Partial<VoucherDto> = {}) =>
  ({ id: "v-1", code: "K7PM-4XQ2", discountCode: "FREEWEEK", discountName: "1 free week", kind: "plan", freeCount: 1, freeUnit: "week", ...over }) as VoucherDto
const LAST_DAY = "Last day, if it has one"

describe("DiscountsField", () => {
  it("adds a second one to the first, and takes one off", () => {
    const { onChange, props } = field(chosen("STUDENT"))
    props.onAdd("freeweek")
    expect(onChange).toHaveBeenLastCalledWith(chosen("STUDENT", "FREEWEEK"))
    props.onRemove("student")
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it("offers each one once, a free week too", () => {
    const { props } = field(chosen("FREEWEEK"))
    expect(props.offered.map(({ title }) => title)).toEqual(["STUDENT", "LAUNCH", "ROOM10"])
  })

  it("stands those for rooms apart", () => {
    const { html, props } = field([])
    expect(props.offered.map(({ group }) => group)).toEqual(["Off the plan", "Off the plan", "Off the plan", "Off rooms"])
    expect(html).toContain("The STUDENT, always")
    expect(html).toContain("The LAUNCH, on 3 bills")
    expect(html).toContain("1 free week")
  })

  it("asks for a last day only where it lasts always", () => {
    expect(field(chosen("STUDENT")).html).toContain(LAST_DAY)
    expect(field(chosen("ROOM10")).html).toContain(LAST_DAY)
    expect(field(chosen("LAUNCH")).html).not.toContain(LAST_DAY)
    expect(field(chosen("FREEWEEK")).html).not.toContain(LAST_DAY)
  })

  it("counts once on a plan sold once, so there the plan’s have no last day", () => {
    const { html } = field(chosen("STUDENT", "LAUNCH"), { once: true })
    expect(html).toContain("The LAUNCH, once")
    expect(html).not.toContain(LAST_DAY)
    expect(field(chosen("ROOM10"), { once: true }).html).toContain(LAST_DAY)
  })

  it("posts them as one list and shows what is wrong", () => {
    const { html } = field([{ discountId: "student", lastDay: "2027-09-30" }], { message: "SUMMER cannot be combined with STUDENT.", wrong: true })
    expect(html).toContain(`name="discounts" value="${JSON.stringify([{ discountId: "student", lastDay: "2027-09-30" }]).replaceAll('"', "&quot;")}"`)
    expect(html).toContain("SUMMER cannot be combined with STUDENT.")
  })

  it("names a voucher by its discount, with its code and what it gives", () => {
    const { html, props, onChange } = field([...chosen("STUDENT"), { voucher: voucher(), lastDay: "" }])
    expect(props.chosen[1]).toMatchObject({ title: "FREEWEEK", detail: "Voucher K7PM-4XQ2, 1 free week, until used up" })
    expect(html).toContain("{&quot;voucherCode&quot;:&quot;K7PM-4XQ2&quot;}")
    props.onRemove("v-1")
    expect(onChange).toHaveBeenLastCalledWith(chosen("STUDENT"))
  })

  it("asks for the last day of a voucher that lasts always", () => {
    const student = voucher({ discountCode: "STUDENT", freeCount: null, freeUnit: null, percentOff: 20 })
    const { html, props } = field([{ voucher: student, lastDay: "" }])
    expect(props.chosen[0]).toMatchObject({ title: "STUDENT", detail: "Voucher K7PM-4XQ2, 20% off, always" })
    expect(html).toContain(LAST_DAY)
  })

  it("has the field for a code under the list only where the form takes one", () => {
    const code = { onFound: vi.fn(), onDiscount: vi.fn(), message: "STUDENT is in the list already." }
    expect(field([], { code }).html).toContain("STUDENT is in the list already.")
    expect(field([]).html).not.toContain("Voucher or discount code")
  })
})
