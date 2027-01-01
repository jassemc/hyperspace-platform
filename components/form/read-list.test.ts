import { beforeEach, expect, it, vi } from "vitest"
import { readList } from "./read-list"
import { readListsAction } from "./read-lists-action"

vi.mock("./read-lists-action", () => ({ readListsAction: vi.fn() }))

const action = vi.mocked(readListsAction)
beforeEach(() => action.mockReset())

it("asks for all lists of one moment in one request", async () => {
  action.mockResolvedValue([[{ id: "extra" }], [{ id: "discount" }]])
  const [extras, discounts] = await Promise.all([readList("extras"), readList("discounts", "plan")])

  expect(action.mock.calls).toEqual([[[{ name: "extras", args: [] }, { name: "discounts", args: ["plan"] }]]])
  expect(extras.results).toEqual([{ id: "extra" }])
  expect(discounts.results).toEqual([{ id: "discount" }])
})

it("gives the other lists when one could not be loaded", async () => {
  action.mockResolvedValue([null, [{ id: "plan" }]])
  const [extras, plans] = await Promise.allSettled([readList("extras"), readList("plans")])

  expect(extras.status).toBe("rejected")
  expect(plans).toEqual({ status: "fulfilled", value: { results: [{ id: "plan" }] } })
})

it("fails every list when the request fails, and asks again the next time", async () => {
  action.mockRejectedValueOnce(new Error("offline"))
  const answers = await Promise.allSettled([readList("extras"), readList("plans")])
  expect(answers.map(({ status }) => status)).toEqual(["rejected", "rejected"])

  action.mockResolvedValue([[]])
  expect(await readList("extras")).toEqual({ results: [] })
})
