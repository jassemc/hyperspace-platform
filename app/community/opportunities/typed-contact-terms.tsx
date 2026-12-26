import { Term, Terms } from "@/components/details-dialog-parts"

/** What was typed with a request where it differs from the member's record. */
export function TypedContactTerms({
  name,
  phone,
}: Readonly<{ name: string | null; phone: string | null }>) {
  if (!name && !phone) return null
  return (
    <Terms>
      {name && <Term label="Requested as" value={name} />}
      {phone && <Term label="Phone given" value={phone} />}
    </Terms>
  )
}
