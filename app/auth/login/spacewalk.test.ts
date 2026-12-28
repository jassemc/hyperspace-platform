import { describe, expect, it } from "vitest"
import { createSpacewalk, DURATION, REST, TETHER_LENGTH } from "./spacewalk"

const frames = (rate: number) => {
  const walk = createSpacewalk()
  return Array.from({ length: DURATION * rate + 1 }, (_, i) => {
    if (i) walk.advance(1 / rate)
    return walk.pose()
  })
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
  it("follows the mouse as far as the tether allows", () => {
    const walk = createSpacewalk()
    walk.advance(DURATION)
    expect(walk.resting).toBe(true)
    walk.grab(REST.body)
    walk.drag({ x: REST.body.x - 15, y: REST.body.y + 5 })
    walk.advance(2)
    expect(walk.resting).toBe(false)
    expect(walk.pose().body.x).toBeCloseTo(REST.body.x - 15, 0)
    expect(walk.pose().body.y).toBeCloseTo(REST.body.y + 5, 0)

    walk.drag({ x: 900, y: -900 })
    walk.advance(2)
    const { tether } = walk.pose()
    expect(lengthOf(tether)).toBeLessThan(TETHER_LENGTH * 1.04)
  })

  it("does not jump when grabbed on the way back", () => {
    const walk = createSpacewalk()
    walk.advance(4.2)
    const { body, tilt } = walk.pose()
    walk.grab({ x: body.x + 6, y: body.y - 4 })
    expect(walk.pose()).toMatchObject({ body, tilt })
    walk.advance(1 / 60)
    expect(Math.hypot(walk.pose().body.x - body.x, walk.pose().body.y - body.y)).toBeLessThan(0.5)
  })

  it("flies on when thrown, then comes home", () => {
    const walk = createSpacewalk()
    walk.advance(DURATION)
    walk.grab(REST.body)
    walk.drag({ x: REST.body.x - 40, y: REST.body.y })
    walk.advance(0.15)
    const { x } = walk.pose().body
    walk.release()
    walk.advance(0.05)
    expect(walk.pose().body.x).toBeLessThan(x - 1)
    walk.advance(DURATION)
    expect(walk.resting).toBe(true)
    expect(walk.pose()).toEqual(REST)
  })
})
