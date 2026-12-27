import { describe, expect, it } from "vitest"
import { ARRIVAL, createHyperspace } from "./hyperspace"

const run = (space: ReturnType<typeof createHyperspace>, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) space.advance(1 / 60)
}
const longest = (space: ReturnType<typeof createHyperspace>) =>
  Math.max(...space.streaks().map(({ from, to }) => Math.hypot(to.x - from.x, to.y - from.y)))

describe("createHyperspace", () => {
  it("opens with long streaks that shrink to stars, then goes dark", () => {
    const space = createHyperspace()
    run(space, 0.3)
    const atLightSpeed = longest(space)
    run(space, 2)
    expect(longest(space)).toBeLessThan(atLightSpeed / 4)
    expect(space.light).toBeGreaterThan(0.5)
    run(space, ARRIVAL)
    expect(space.light).toBe(0)
    expect(space.resting).toBe(true)
  })

  it("jumps to light speed and stays there until it is told to drop", () => {
    const space = createHyperspace()
    run(space, ARRIVAL + 1)
    space.jump()
    run(space, 1)
    expect(space.light).toBe(1)
    expect(space.speed).toBeGreaterThan(1.4)
    run(space, 10)
    expect(space.resting).toBe(false)
    space.drop()
    run(space, ARRIVAL + 0.1)
    expect(space.resting).toBe(true)
  })

  it("does nothing when told to drop without a jump", () => {
    const space = createHyperspace()
    run(space, ARRIVAL + 1)
    space.drop()
    expect(space.resting).toBe(true)
  })

  it("lets every star fly away from the middle", () => {
    const space = createHyperspace()
    run(space, 1)
    for (const { from, to } of space.streaks()) expect(Math.hypot(to.x, to.y)).toBeGreaterThan(Math.hypot(from.x, from.y))
  })
})
