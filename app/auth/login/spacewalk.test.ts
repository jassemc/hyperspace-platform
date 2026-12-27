import { describe, expect, it } from "vitest"
import { createSpacewalk, DURATION, REST, TETHER_LENGTH } from "./spacewalk"

const frames = (rate: number) => {
  const poseAt = createSpacewalk()
  return Array.from({ length: DURATION * rate + 1 }, (_, i) => poseAt(i / rate))
}
const lengthOf = (points: { x: number; y: number }[]) =>
  points.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - points[i].x, point.y - points[i].y), 0)

describe("createSpacewalk", () => {
  it("starts and ends at rest", () => {
    const all = frames(60)
    expect(all[0]).toMatchObject({ body: REST.body, tilt: REST.tilt, tether: REST.tether })
    expect(all.at(-1)).toEqual(REST)
  })

  it("drifts away visibly, but stays clear of the title and the edge of a small phone", () => {
    const all = frames(60)
    expect(Math.min(...all.map(({ body }) => body.y))).toBeLessThan(REST.body.y - 6)
    for (const { body } of all) expect(Math.abs(body.x - REST.body.x)).toBeLessThan(6)
  })

  it("never stretches the tether or lets it off the word", () => {
    for (const { tether } of frames(60)) {
      expect(tether[0]).toEqual(REST.tether[0])
      expect(lengthOf(tether)).toBeLessThan(TETHER_LENGTH * 1.04)
    }
  })

  it("moves without jumps", () => {
    const all = frames(60)
    for (let i = 1; i < all.length; i++) {
      expect(Math.hypot(all[i].body.x - all[i - 1].body.x, all[i].body.y - all[i - 1].body.y)).toBeLessThan(1)
      expect(Math.abs(all[i].tilt - all[i - 1].tilt)).toBeLessThan(2)
    }
  })

  it("looks the same on slow and fast screens", () => {
    const slow = frames(30)
    const fast = frames(120)
    slow.forEach(({ body }, i) => expect(Math.hypot(body.x - fast[i * 4].body.x, body.y - fast[i * 4].body.y)).toBeLessThan(0.6))
  })
})
