import type { ExtraDto, RequestedExtraDto } from "@/lib/service/HsService"

/** What can be ticked: the extras already asked for, at the price of that day, then the plan's others. */
export function offeredExtras(
  planExtras: Pick<ExtraDto, "id" | "name" | "priceHt" | "vatRate">[],
  asked: RequestedExtraDto[]
): RequestedExtraDto[] {
  return [
    ...asked,
    ...planExtras
      .filter(({ id }) => !asked.some(({ extraId }) => extraId === id))
      .map(({ id, name, priceHt, vatRate }) => ({ extraId: id, name, priceHt, vatRate })),
  ]
}
