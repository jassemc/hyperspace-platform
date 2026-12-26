"use client"

import type { MembershipDto } from "@/lib/service/HsService"
import { EditMembershipForm } from "./edit-membership-form"
import { NewMembershipForm } from "./new-membership-form"

interface MembershipFormDialogProps {
  isOpen: boolean
  onClose: () => void
  editingMembership?: MembershipDto | null
  /** Opened from a member's or a company's page: it starts on them. */
  defaultMemberId?: string
  defaultCompanyId?: string
  defaultCustomerName?: string
}

/** Mount it only while open: both forms start from their props once. */
export function MembershipFormDialog({ isOpen, onClose, editingMembership, ...customer }: Readonly<MembershipFormDialogProps>) {
  if (!isOpen) return null
  return editingMembership ? (
    <EditMembershipForm key={editingMembership.id} membership={editingMembership} onClose={onClose} />
  ) : (
    <NewMembershipForm {...customer} onClose={onClose} />
  )
}
