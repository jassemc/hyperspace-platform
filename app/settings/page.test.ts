import { expect, it, vi } from "vitest"
import SettingsPage from "./page"

const redirect = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ redirect }))

it("opens on Business", () => {
  SettingsPage()
  expect(redirect).toHaveBeenCalledWith("/settings/business")
})
