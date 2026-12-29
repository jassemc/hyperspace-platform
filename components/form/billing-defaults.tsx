"use client"

import { createContext, use, type ReactNode } from "react"
import type { BusinessSettingsDto } from "@/lib/service/HsService"

type Defaults = Pick<BusinessSettingsDto, "vatRate" | "stampDuty" | "paymentDays">

const Settings = createContext<Promise<Defaults | undefined> | null>(null)

/** Gives the forms inside it the billing settings; undefined when they could not be loaded. */
export function BillingDefaults({
  settings,
  children,
}: Readonly<{ settings: Promise<Defaults | undefined>; children: ReactNode }>) {
  return <Settings value={settings}>{children}</Settings>
}

function useDefaults(): Defaults | undefined {
  const settings = use(Settings)
  return settings ? use(settings) : undefined
}

/** The VAT rate a new price starts with, in percent. */
export function useVatDefault(): number {
  return useDefaults()?.vatRate ?? 19
}

/** The timbre fiscal a new invoice gets, in TND. Undefined when it could not be loaded. */
export function useStampDuty(): number | undefined {
  return useDefaults()?.stampDuty
}

/** The days a client has to pay a new invoice. Undefined when they could not be loaded. */
export function usePaymentDays(): number | undefined {
  return useDefaults()?.paymentDays
}
