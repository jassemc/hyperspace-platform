import { text } from "@/lib/action-state"
import type { AddressDto } from "@/lib/service/HsService"

/** The address fields of a form; undefined when all are blank. */
export function parseAddress(formData: FormData): AddressDto | undefined {
  const address: AddressDto = {
    street: text(formData, "street"),
    city: text(formData, "city"),
    state: text(formData, "state"),
    zip: text(formData, "zip"),
    country: text(formData, "country"),
  }

  const hasValue = Object.values(address).some((value) => value !== undefined)
  return hasValue ? address : undefined
}

export function addressLine(address?: AddressDto | null): string | null {
  if (!address) return null
  if (address.formattedAddress) return address.formattedAddress
  const parts = [
    address.street,
    [address.zip, address.city].filter(Boolean).join(" "),
    address.state,
    address.country,
  ].filter((part) => Boolean(part?.trim()))
  return parts.length > 0 ? parts.join(", ") : null
}
