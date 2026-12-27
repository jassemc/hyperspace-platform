/** Which cards are open: the one named in the address, and any opened before it. */
export interface OpenRooms {
  others: string[]
  address: string | null
}

export const isRoomOpen = ({ others, address }: OpenRooms, id: string) => id === address || others.includes(id)

/**
 * A click on a card. The others stay as they are: closing one above would move
 * the card just clicked, and two open cards can be compared.
 */
export function toggleRoom({ others, address }: OpenRooms, id: string): OpenRooms {
  const rest = others.filter((other) => other !== id)
  if (id === address) return { others: rest, address: null }
  if (others.includes(id)) return { others: rest, address }
  return { others: address ? [...rest, address] : rest, address: id }
}
