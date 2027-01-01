import { expect, it } from "vitest"
import { unanswered } from "./use-form-save"

it("still knows who an earlier try added when no answer comes back", () => {
  const added = { memberId: "m-9", person: { fullName: "Amira" } }
  const state = unanswered({ success: false, error: "The plan is full", problemType: "plan_full", added })
  expect(state).toMatchObject({ success: false, unsure: true, added })
  expect(state.error).toMatch(/may or may not be saved/)
  expect(state.problemType).toBeUndefined()
})
