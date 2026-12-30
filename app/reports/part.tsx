import type { ReactNode } from "react"

/** One of the parts Reports is divided in, which the links at the top jump to. */
export function Part({ id, title, children }: Readonly<{ id: string; title: string; children: ReactNode }>) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6">
      <h2 id={`${id}-title`} className="mx-4 mb-6 border-b pb-2 text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em]">
        {title}
      </h2>
      <div className="space-y-10">{children}</div>
    </section>
  )
}
