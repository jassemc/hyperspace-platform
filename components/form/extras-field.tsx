import { formatHtAsTtc } from "@/lib/format"
import type { ExtraDto } from "@/lib/service/HsService"
import { TagList } from "./tag-list"

type Extra = Pick<ExtraDto, "id" | "name" | "priceHt" | "vatRate" | "amenityIcon">

/** The extras people can add to a plan or a room price. Posts the chosen ones as `extraIds`. */
export function ExtrasField({
  list,
  own = [],
  value,
  onChange,
}: Readonly<{
  list: { items: Extra[] | null; failed: boolean }
  /** What was chosen before. It stays when the list no longer has it. */
  own?: Extra[]
  value: string[]
  onChange: (value: string[]) => void
}>) {
  const listed = list.items ?? []
  const all = [...listed, ...own.filter(({ id }) => !listed.some((extra) => extra.id === id))]
  return (
    <TagList
      title="Extras people can add"
      hint="They choose them when they buy, and pay for them on top."
      findLabel="Find an extra"
      empty="There are no extras yet. Add them under Billing."
      name="extraIds"
      tags={all.map(({ id, name, priceHt, vatRate, amenityIcon }) => ({ id, name, icon: amenityIcon, detail: formatHtAsTtc(priceHt, vatRate) }))}
      loading={list.items === null}
      failed={list.failed}
      keeps={own.length > 0}
      picked={value}
      onChange={onChange}
    />
  )
}
