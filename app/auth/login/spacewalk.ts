type Point = { x: number; y: number }

export type Pose = {
  body: Point
  /** All angles are in degrees. */
  tilt: number
  arms: number
  legs: number
  wave: number
  tether: Point[]
}

/** How long the astronaut moves, in seconds. */
export const DURATION = 5

const HIP = { x: -7.4, y: 7.4 }
const STEP = 1 / 120
const TETHER: Point[] = [
  { x: 2, y: 63 },
  { x: 9, y: 64 },
  { x: 15, y: 61.5 },
  { x: 18, y: 55.5 },
  { x: 20, y: 49.5 },
  { x: 24.5, y: 45.5 },
  { x: 31, y: 45 },
  { x: 37, y: 41.5 },
]

const between = (from: number, to: number, value: number) => {
  const part = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return part * part * (3 - 2 * part)
}
const mix = (a: number, b: number, part: number) => a + (b - a) * part
const mixPoint = (a: Point, b: Point, part: number) => ({ x: mix(a.x, b.x, part), y: mix(a.y, b.y, part) })

function hipOf(body: Point, tilt: number): Point {
  const angle = (tilt * Math.PI) / 180
  return {
    x: body.x + HIP.x * Math.cos(angle) - HIP.y * Math.sin(angle),
    y: body.y + HIP.x * Math.sin(angle) + HIP.y * Math.cos(angle),
  }
}

const restBody = { x: 51.25, y: 29.15 }
const restTilt = 14

export const REST: Pose = {
  body: restBody,
  tilt: restTilt,
  arms: 0,
  legs: 0,
  wave: 0,
  tether: [...TETHER, hipOf(restBody, restTilt)],
}

const LINKS = REST.tether.slice(1).map((point, i) => Math.hypot(point.x - REST.tether[i].x, point.y - REST.tether[i].y))
export const TETHER_LENGTH = LINKS.reduce((sum, link) => sum + link, 0)

/** Moves the tether by its own inertia, then pulls its links back to length. */
function swingTether(rope: Point[], before: Point[], hip: Point) {
  for (let i = 1; i < rope.length - 1; i++) {
    const { x, y } = rope[i]
    rope[i] = { x: x + (x - before[i].x) * 0.985, y: y + (y - before[i].y) * 0.985 }
    before[i] = { x, y }
  }
  rope[rope.length - 1] = hip
  for (let pass = 0; pass < 12; pass++) {
    for (let i = 0; i < LINKS.length; i++) {
      const a = rope[i]
      const b = rope[i + 1]
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const pull = (length - LINKS[i]) / length
      const aFixed = i === 0
      const bFixed = i === LINKS.length - 1
      const share = aFixed || bFixed ? 1 : 0.5
      if (!aFixed) rope[i] = mixPoint(a, b, pull * share)
      if (!bFixed) rope[i + 1] = mixPoint(b, a, pull * share)
    }
  }
}

/**
 * A weightless push away from the word: the astronaut drifts, the tether goes
 * tight and pulls them back, and they come to rest where they started.
 */
export function createSpacewalk() {
  let time = 0
  let body = { ...REST.body }
  const speed = { x: 7, y: -30 }
  let tilt = REST.tilt
  let spin = -40
  let arms = 0
  let armSpeed = 0
  let legs = 0
  let legSpeed = 0
  const rope = REST.tether.map((point) => ({ ...point }))
  const before = rope.map((point) => ({ ...point }))

  function step() {
    time += STEP
    speed.x += (-4.2 * (body.x - REST.body.x) - 1.2 * speed.x) * STEP
    speed.y += (-3.6 * (body.y - REST.body.y) - 1.1 * speed.y) * STEP
    const turn = -3 * (tilt - REST.tilt) - 1.1 * spin
    spin += turn * STEP
    body = { x: body.x + speed.x * STEP, y: body.y + speed.y * STEP }
    tilt += spin * STEP

    const anchor = REST.tether[0]
    const hip = hipOf(body, tilt)
    const reach = Math.hypot(hip.x - anchor.x, hip.y - anchor.y)
    if (reach > TETHER_LENGTH) {
      const out = { x: (hip.x - anchor.x) / reach, y: (hip.y - anchor.y) / reach }
      const slip = reach - TETHER_LENGTH
      body = { x: body.x - out.x * slip, y: body.y - out.y * slip }
      const away = speed.x * out.x + speed.y * out.y
      if (away > 0) {
        speed.x -= out.x * away * 1.15
        speed.y -= out.y * away * 1.15
        spin += away * 1.1
      }
    }

    armSpeed += (-38 * (arms + spin * 0.32) - 5 * armSpeed) * STEP
    legSpeed += (-20 * (legs + spin * 0.42) - 3.4 * legSpeed) * STEP
    arms += armSpeed * STEP
    legs += legSpeed * STEP
    swingTether(rope, before, hipOf(body, tilt))
  }

  return function poseAt(seconds: number): Pose {
    const until = Math.min(seconds, DURATION)
    while (time + STEP <= until) step()
    if (seconds >= DURATION) return REST

    const home = between(DURATION - 1.6, DURATION, seconds)
    const greeting = between(1.1, 1.7, seconds) * (1 - between(3.1, 3.8, seconds))
    return {
      body: mixPoint(body, REST.body, home),
      tilt: mix(tilt, REST.tilt, home),
      arms: mix(arms, 0, home),
      legs: mix(legs, 0, home),
      wave: greeting * (-20 + 15 * Math.sin((seconds - 1.1) * 7)),
      tether: rope.map((point, i) => mixPoint(point, REST.tether[i], home)),
    }
  }
}

/** A smooth line through the tether, as an SVG path. */
export function tetherPath(points: Point[]) {
  const at = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`
  const curves = points.slice(1, -1).map((point, i) => {
    const next = points[i + 2]
    return `Q${at(point)} ${at(i === points.length - 3 ? next : mixPoint(point, next, 0.5))}`
  })
  return `M${at(points[0])}${curves.join("")}`
}

export const bodyTransform = ({ body, tilt }: Pose) =>
  `translate(${body.x.toFixed(2)} ${body.y.toFixed(2)}) rotate(${tilt.toFixed(2)}) scale(0.92) translate(-24 -30)`
