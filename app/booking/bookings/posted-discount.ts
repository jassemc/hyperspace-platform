import { text } from "@/lib/action-state"
import type { UpdateBookingDto } from "@/lib/service/HsService"

/**
 * What an edit changes about the discount, from the chosen and the `current…` fields of the form.
 * Nothing for one that was left alone: sent again, it would price the booking again.
 */
export function postedChange(formData: FormData): Pick<UpdateBookingDto, "discountId" | "voucherCode"> {
  const voucherCode = text(formData, "voucherCode")
  const discountId = text(formData, "discountId")
  const heldVoucher = text(formData, "currentVoucherCode")
  if (voucherCode === heldVoucher && discountId === text(formData, "currentDiscountId")) return {}
  if (voucherCode) return { voucherCode }
  if (discountId) return { discountId }
  // `discountId: null` leaves a voucher where it is.
  return heldVoucher ? { voucherCode: null } : { discountId: null }
}
