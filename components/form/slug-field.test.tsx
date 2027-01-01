import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { newSlug } from "@/lib/action-state"
import { SlugField } from "./slug-field"

const form = (slug?: string) => {
  const data = new FormData()
  if (slug !== undefined) data.set("slug", slug)
  return data
}

it("offers the slug of the name for a new item", () => {
  const html = renderToStaticMarkup(<SlugField name="Café & pastry tray" />)
  expect(html).toContain('value="cafe_pastry_tray"')
  expect(html).not.toContain('disabled=""')
})

it("only shows the slug an item has, whatever its name is now", () => {
  const html = renderToStaticMarkup(<SlugField slug="full_time" name="Orbit" />)
  expect(html).toContain('value="full_time"')
  expect(html).toContain('disabled=""')
})

it("sends the slug typed, else that of the name, else none", () => {
  expect(newSlug(form("full_time"), "Orbit")).toBe("full_time")
  expect(newSlug(form(""), "Orbit")).toBe("orbit")
  expect(newSlug(form(), "قاعة")).toBeUndefined()
})
