import type { ReactNode } from "react"

/** A page's heading: heavy and light together, the way the logo is lettered. */
export function PageTitle({ children, light }: Readonly<{ children: ReactNode; light?: ReactNode }>) {
  return (
    <h1 className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] md:text-[3.125rem]">
      {children}
      {light && <span className="font-extralight"> {light}</span>}
    </h1>
  )
}
