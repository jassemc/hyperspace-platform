import { expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

vi.mock("./add-plan-category-form", () => ({ AddPlanCategoryForm: () => null }))
import { plansOnSaleText } from "./plan-category-list"

it("names the plans on sale, and says which are hidden", () => {
  const plan = (name: string, hidden = false) => ({ id: name, name, hidden })
  const text = (...plans: ReturnType<typeof plan>[]) => renderToStaticMarkup(<>{plansOnSaleText(plans)}</>)
  expect(text(plan("Orbit"), plan("Station", true))).toBe("Orbit, Station (hidden)")
  expect(text()).toContain("None")
})
