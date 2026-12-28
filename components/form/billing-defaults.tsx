"use client"

import { createContext, use, type ReactNode } from "react"

const VatRate = createContext<Promise<number | undefined> | null>(null)

/** Gives the forms inside it the VAT rate from the business settings; undefined when it could not be loaded. */
export function VatDefault({ rate, children }: Readonly<{ rate: Promise<number | undefined>; children: ReactNode }>) {
  return <VatRate value={rate}>{children}</VatRate>
}

/** The VAT rate a new price starts with, in percent. */
export function useVatDefault(): number {
  const rate = use(VatRate)
  return (rate && use(rate)) ?? 19
}
