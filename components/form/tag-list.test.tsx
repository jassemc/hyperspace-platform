import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { TagList } from "./tag-list"

const html = (picked: string[], name?: string) =>
  renderToStaticMarkup(
    <TagList
      title="Extras" hint="" findLabel="Find" empty="None yet." name={name}
      tags={[{ id: "locker", name: "Locker", detail: "30 TND HT" }, { id: "parking", name: "Parking" }]}
      loading={false} failed={false} keeps={false} picked={picked} onChange={() => {}}
    />
  )

describe("TagList", () => {
  it("shows the price of a tag that has one", () => {
    expect(html([])).toContain("30 TND HT")
  })

  it("posts only chosen tags that are on offer", () => {
    expect(html(["parking", "archived"], "extraIds").match(/<input type="hidden"[^>]*>/g)).toEqual(['<input type="hidden" name="extraIds" value="parking"/>'])
  })

  it("posts nothing without a name", () => {
    expect(html(["parking"])).not.toContain("<input")
  })
})
