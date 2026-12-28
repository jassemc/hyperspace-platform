import { describe, expect, it } from "vitest"
import { CALM, createMood } from "./mood"

const after = (act: (mood: ReturnType<typeof createMood>) => void, seconds = 2) => {
  const mood = createMood()
  act(mood)
  mood.advance(seconds)
  return mood
}

describe("createMood", () => {
  it("is calm and rests while nothing happens", () => {
    const mood = createMood()
    expect(mood.face()).toEqual(CALM)
    expect(mood.resting).toBe(true)
  })

  it("looks where something happens, and keeps its eyes inside the visor", () => {
    const face = after((mood) => mood.lookAlong(-900, 600)).face()
    expect(face.eyeX).toBeLessThan(-0.6)
    expect(face.eyeY).toBeGreaterThan(0.4)
    expect(Math.hypot(face.eyeX, face.eyeY)).toBeLessThanOrEqual(1)
  })

  it("covers both eyes for a hidden password and one for a shown password", () => {
    const mood = after((mood) => mood.guard("hide"))
    expect(mood.face().backArm).toBeCloseTo(154, 0)
    expect(mood.face().frontArm).toBeCloseTo(-71, 0)
    mood.guard("peek")
    mood.advance(2)
    expect(mood.face().backArm).toBeCloseTo(0, 0)
    expect(mood.face().frontArm).toBeCloseTo(-71, 0)
    mood.guard("look")
    mood.advance(2)
    expect(mood.face().frontArm).toBeCloseTo(0, 0)
    expect(mood.resting).toBe(true)
  })

  it("shakes its head when a login is wrong, then goes back to looking", () => {
    const mood = createMood()
    mood.lookAlong(500, -500)
    mood.signal("trying")
    mood.advance(1)
    expect(mood.face().backArm).toBeGreaterThan(80)
    mood.signal("wrong")
    mood.advance(0.1)
    expect(Math.abs(mood.face().shake)).toBeGreaterThan(3)
    mood.advance(0.9)
    expect(mood.face()).toMatchObject({ shake: 0 })
    expect(mood.face().eyeY).toBeGreaterThan(0.8)
    expect(mood.resting).toBe(false)
    mood.advance(3)
    expect(mood.face().eyeY).toBeLessThan(0)
    expect(mood.resting).toBe(true)
  })

  it("shows its face when a login is wrong, also at the password", () => {
    const mood = after((mood) => {
      mood.guard("hide")
      mood.signal("wrong")
    }, 1)
    expect(mood.face().reach).toBeLessThan(0.05)
    mood.advance(3)
    expect(mood.face().reach).toBeCloseTo(1, 1)
  })

  it("lets go of the visor while it is held", () => {
    const mood = after((mood) => {
      mood.guard("hide")
      mood.hold(true)
    })
    expect(mood.face().reach).toBeCloseTo(0, 1)
    expect(mood.face().eyeSize).toBeGreaterThan(1.3)
  })
})
