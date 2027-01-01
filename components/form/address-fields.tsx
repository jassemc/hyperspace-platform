import { TextField } from "@/components/form/fields"
import type { AddressDto } from "@/lib/service/HsService"

/** Read back with `parseAddress`. */
export function AddressFields({ address }: Readonly<{ address?: AddressDto | null }>) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField name="street" label="Street" fieldClassName="sm:col-span-2" defaultValue={address?.street ?? ""} autoComplete="off" />
      <TextField name="zip" label="Postcode" defaultValue={address?.zip ?? ""} autoComplete="off" />
      <TextField name="city" label="City" defaultValue={address?.city ?? ""} autoComplete="off" />
      <TextField name="state" label="Region" defaultValue={address?.state ?? ""} autoComplete="off" />
      <TextField name="country" label="Country" defaultValue={address?.country ?? ""} autoComplete="off" />
    </div>
  )
}
