import { expect, it } from "vitest"
import { findTime } from "./time-picker"

const times = ["08:30", "09:00", "09:30", "14:00", "14:30", "20:00"]

it.each([
  ["14", "14:00"],
  ["9", "09:00"],
  ["09", "09:00"],
  ["143", "14:30"],
  ["2", "20:00"],
  ["7", undefined],
])("typing %s finds %s", (typed, time) => {
  expect(findTime(times, typed)).toBe(time)
})
