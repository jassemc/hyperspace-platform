import type { FormReads } from "./form-reads"
import { type Ask, readListsAction } from "./read-lists-action"

type Name = keyof FormReads
type Row<K extends Name> = NonNullable<Awaited<ReturnType<FormReads[K]>>>[number]

interface Waiting extends Ask {
  resolve: (rows: unknown[]) => void
  reject: (reason: unknown) => void
}

let waiting: Waiting[] = []

async function send() {
  const asked = waiting
  waiting = []
  try {
    const answers = await readListsAction(asked.map(({ name, args }) => ({ name, args })))
    asked.forEach(({ name, resolve, reject }, index) => {
      const rows = answers[index]
      if (rows) resolve(rows)
      else reject(new Error(`Could not load ${name}`))
    })
  } catch (error) {
    asked.forEach(({ reject }) => reject(error))
  }
}

/**
 * A list for a form, from the browser. All that are asked for in the same moment, as when a form opens, go as one
 * request. Next.js runs the server actions of a browser one after another, so one action per list would make each
 * wait for the one before. `form-reads.ts` has the names.
 */
export function readList<K extends Name>(name: K, ...args: Parameters<FormReads[K]>): Promise<{ results: Row<K>[] }> {
  return new Promise<unknown[]>((resolve, reject) => {
    waiting.push({ name, args, resolve, reject })
    if (waiting.length === 1) queueMicrotask(send)
  }).then((rows) => ({ results: rows as Row<K>[] }))
}
