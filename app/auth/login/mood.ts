export type Signal = "trying" | "wrong"

/** What the login form tells the astronaut, who stands outside of it. */
const signals = new EventTarget()

export const tellSpacewalker = (signal: Signal) => signals.dispatchEvent(new Event(signal))

export function onSignal(signal: Signal, handle: () => void, options: { signal: AbortSignal }) {
  signals.addEventListener(signal, handle, options)
}

/** Angles are in degrees, `eyeX` and `eyeY` run from -1 to 1. */
export type Face = {
  eyeX: number
  eyeY: number
  /** 1 is normal, more is surprised. */
  eyeSize: number
  backArm: number
  frontArm: number
  /** How far the arms stretch to reach the visor, from 0 to 1. */
  reach: number
  shake: number
}

export const CALM: Face = { eyeX: 0, eyeY: 0, eyeSize: 1, backArm: 0, frontArm: 0, reach: 0, shake: 0 }

/** `peek` keeps one hand up and looks past the other. */
export type Privacy = "look" | "hide" | "peek"

const SHAKING = 0.9
const SAD = 2.2
const COVER = { backArm: 154, frontArm: -71 }
const NAMES = ["eyeX", "eyeY", "eyeSize", "backArm", "frontArm", "reach"] as const
const STEP = 1 / 120

/** What the astronaut thinks of what happens on the page. */
export function createMood() {
  const face: Face = { ...CALM }
  const speed = { eyeX: 0, eyeY: 0, eyeSize: 0, backArm: 0, frontArm: 0, reach: 0 }
  let gaze = { x: 0, y: 0 }
  let privacy: Privacy = "look"
  let held = false
  let trying = false
  let sinceWrong = Infinity
  let spare = 0

  function wanted(): Omit<Face, "shake"> {
    const eyes = sinceWrong < SAD ? { eyeX: 0, eyeY: 1 } : { eyeX: gaze.x, eyeY: gaze.y }
    if (held) return { ...eyes, eyeSize: 1.35, backArm: 95, frontArm: -20, reach: 0 }
    if (trying) return { eyeX: 0, eyeY: -1, eyeSize: 1.1, backArm: 95, frontArm: -20, reach: 0 }
    if (sinceWrong < SAD) return { ...eyes, eyeSize: 1, backArm: 0, frontArm: 0, reach: 0 }
    if (privacy === "hide") return { ...eyes, eyeSize: 1, ...COVER, reach: 1 }
    if (privacy === "peek") return { ...eyes, eyeSize: 1.15, backArm: 0, frontArm: COVER.frontArm, reach: 1 }
    return { ...eyes, eyeSize: 1, backArm: 0, frontArm: 0, reach: 0 }
  }

  function step() {
    const target = wanted()
    for (const name of NAMES) {
      speed[name] += (130 * (target[name] - face[name]) - 19 * speed[name]) * STEP
      face[name] += speed[name] * STEP
    }
    sinceWrong += STEP
    face.shake = sinceWrong < SHAKING ? 13 * Math.sin(sinceWrong * 21) * (1 - sinceWrong / SHAKING) : 0
  }

  return {
    face: (): Face => ({ ...face }),
    get resting() {
      const target = wanted()
      return sinceWrong >= SAD && NAMES.every((name) => Math.abs(target[name] - face[name]) < 0.01 && Math.abs(speed[name]) < 0.05)
    },
    advance(seconds: number) {
      spare += seconds
      while (spare >= STEP - 1e-9) {
        step()
        spare -= STEP
      }
    },
    /** Looks along a line from the eyes, a glance for what is near and a full turn for what is far. */
    lookAlong(x: number, y: number) {
      const distance = Math.hypot(x, y)
      gaze = { x: x / (distance + 40), y: y / (distance + 40) }
    },
    guard(next: Privacy) {
      privacy = next
    },
    hold(next: boolean) {
      held = next
    },
    signal(next: Signal) {
      trying = next === "trying"
      sinceWrong = next === "wrong" ? 0 : Infinity
    },
  }
}
