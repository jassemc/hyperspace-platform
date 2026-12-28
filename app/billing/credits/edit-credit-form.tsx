"use client"

import { useState } from "react"
import { DayField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { sentence } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { apiString } from "@/lib/api-value"
import type { CreditTransactionDto } from "@/lib/service/HsService"
import { updateCreditAction } from "./actions"
import { useResourceTypes } from "./use-resource-types"

interface EditCreditFormProps {
  isOpen: boolean
  onClose: () => void
  editingCredit?: CreditTransactionDto | null
}

/** The API lets only the last day, the rooms and the reason change. */
export function EditCreditForm({ isOpen, onClose, editingCredit }: Readonly<EditCreditFormProps>) {
  if (!isOpen || !editingCredit) return null
  return <CreditForm key={editingCredit.id} credit={editingCredit} onClose={onClose} />
}

function CreditForm({ credit, onClose }: Readonly<{ credit: CreditTransactionDto; onClose: () => void }>) {
  const ownTypeId = apiString(credit.resourceTypeId) ?? ""
  const [expiresAt, setExpiresAt] = useState(credit.expiresAt?.slice(0, 10) ?? "")
  const [typeId, setTypeId] = useState(ownTypeId)
  const { types, failed } = useResourceTypes()
  const { save, pending, error } = useFormSave<ActionState>({
    action: updateCreditAction,
    done: "Credit saved",
    fallback: "The credit could not be saved.",
    onClose,
  })

  return (
    <FormDialog
      small
      title="Edit credit"
      description={`${credit.delta} of ${sentence(credit.creditType).toLowerCase()}. To change the amount or the kind, delete it and add a new one.`}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Save changes" pending={pending} error={error} />}
    >
      <input type="hidden" name="id" value={credit.id} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="resourceTypeId"
          label="Good for"
          value={typeId}
          onChange={(event) => setTypeId(event.target.value)}
          hint={failed ? "The kinds of room could not be loaded. It stays as it is." : null}
        >
          <option value="">Every kind of room</option>
          {/* Its own kind needs an option before the list is here, or a save would drop it. */}
          {ownTypeId && !types?.some(({ id }) => id === ownTypeId) && <option value={ownTypeId}>The kind it has now</option>}
          {types?.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </SelectField>
        <DayField
          label="Use it by"
          name="expiresAt"
          value={expiresAt}
          onChange={setExpiresAt}
          placeholder="No end date"
          clearable
        />
      </div>
      <TextField name="reason" label="Why" defaultValue={apiString(credit.reason) ?? ""} />
    </FormDialog>
  )
}
