type Star = { x: number; y: number; z: number }

/** From the tail to the head, measured from the middle, with 1 as half of the longer side. */
export type Streak = { from: { x: number; y: number }; to: { x: number; y: number }; near: number }

const LIGHT_SPEED = 1.5
const DRIFT = 0.025
const NEAREST = 0.08
/** How long a drop out of hyperspace lasts, in seconds, until the last star is gone. */
export const ARRIVAL = 4

/** Stars that fly past, as dots when slow and as long streaks at light speed. Starts by dropping out of hyperspace. */
export function createHyperspace(count = 190, random: () => number = Math.random) {
  const place = (z: number): Star => {
    const angle = random() * Math.PI * 2
    const away = 0.08 + random() * 0.92
    return { x: Math.cos(angle) * away, y: Math.sin(angle) * away, z }
  }
  const stars = Array.from({ length: count }, () => place(NEAREST + random() * (1 - NEAREST)))
  let speed = LIGHT_SPEED
  let light = 0
  let sinceDrop = 0
  let jumping = false

  return {
    jump() {
      jumping = true
    },
    drop() {
      if (jumping) sinceDrop = 0
      jumping = false
    },
    get speed() {
      return speed
    },
    /** How bright the stars are, from 0 to 1. */
    get light() {
      return light
    },
    get resting() {
      return !jumping && sinceDrop >= ARRIVAL
    },
    advance(seconds: number) {
      sinceDrop += seconds
      const fast = jumping || sinceDrop < 0.35
      speed += ((fast ? LIGHT_SPEED : DRIFT) - speed) * (1 - Math.exp(-seconds * (fast ? 5 : 3.5)))
      const fading = !jumping && sinceDrop > ARRIVAL - 1.8
      light = fading ? Math.min(light, Math.max(0, (ARRIVAL - sinceDrop) / 1.8)) : Math.min(1, light + seconds * 5)
      stars.forEach((star, i) => {
        star.z -= speed * seconds
        if (star.z < NEAREST) stars[i] = place(1)
      })
    },
    streaks: (): Streak[] =>
      stars.map(({ x, y, z }) => {
        const tail = Math.min(1.1, z + speed * 0.13)
        return { from: { x: x * (0.16 / tail), y: y * (0.16 / tail) }, to: { x: x * (0.16 / z), y: y * (0.16 / z) }, near: 1 - z }
      }),
  }
}
