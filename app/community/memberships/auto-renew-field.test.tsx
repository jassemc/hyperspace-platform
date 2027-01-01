import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { AutoRenewField } from "./auto-renew-field"

const field = (value: boolean) => renderToStaticMarkup(<AutoRenewField value={value} onChange={() => {}} />)

it("sends the choice when ticked, and says what happens", () => {
  const html = field(true)
  expect(html).toContain('<input type="hidden" name="autoRenew" value="true"/>')
  expect(html).toContain("checked")
  expect(html).toContain("When the next period is due, its fee and credits are added and a draft invoice is prepared for you to check.")
})

it("sends the choice when not ticked too, as leaving it out would tick it", () => {
  const html = field(false)
  expect(html).toContain('<input type="hidden" name="autoRenew" value="false"/>')
  expect(html).not.toContain("checked")
  expect(html).toContain("It does not end. When the next period is due, it waits on Today until you press Renew.")
})

it("sends nothing while it is as saved, so an old form does not undo a colleague's choice", () => {
  const edited = (value: boolean) => renderToStaticMarkup(<AutoRenewField value={value} saved onChange={() => {}} />)
  expect(edited(true)).not.toContain('name="autoRenew"')
  expect(edited(false)).toContain('<input type="hidden" name="autoRenew" value="false"/>')
})
