"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { UserPlus } from "lucide-react"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SearchPicker, type PickerOption } from "@/components/form/search-picker"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import type { ActionState } from "@/lib/action-state"
import type { MemberDto } from "@/lib/service/HsService"
import { attachMemberAction, searchAttachableMembers } from "./actions"

export function AttachMemberButton({ companyId }: Readonly<{ companyId: string }>) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button size="touch" onClick={() => setIsOpen(true)}>
        <UserPlus aria-hidden />
        Add person
      </Button>
      {isOpen && <AttachMemberForm companyId={companyId} onClose={() => setIsOpen(false)} />}
    </>
  )
}

export function AttachMemberForm({ companyId, onClose }: Readonly<{ companyId: string; onClose: () => void }>) {
  const router = useRouter()
  const [term, setTerm] = useState("")
  // Kept with the term it answers, so an old answer never shows for a new name.
  const [answer, setAnswer] = useState<{ term: string; members: MemberDto[] | null } | null>(null)
  const [chosen, setChosen] = useState<PickerOption | null>(null)
  const wanted = term.trim()
  const { save, pending, error } = useFormSave<ActionState>({
    action: attachMemberAction,
    done: "Person added to the company",
    fallback: "The person could not be added.",
    onClose: () => {
      router.refresh()
      onClose()
    },
  })

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      searchAttachableMembers(wanted)
        .catch(() => null)
        .then((members) => !cancelled && setAnswer({ term: wanted, members }))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [wanted])

  const settled = answer?.term === wanted ? answer : null
  const options = (settled?.members ?? []).map(({ id, fullName, email, phone }) => ({ id, title: fullName, detail: email || phone || "" }))
  const message = () => {
    if (!settled) return "Searching…"
    if (!settled.members) return "The search did not work. Type the name again to retry."
    if (options.length > 0) return null
    return wanted ? `Nobody without a company is called “${wanted}”.` : "Type a name to search."
  }

  return (
    <FormDialog
      small
      title="Add a person to this company"
      description="Only people without a company are listed. To move someone from another company, open that company."
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label="Add person" pending={pending} missing={chooseFirst([!chosen && "a person"])} error={error} />}
    >
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="memberId" value={chosen?.id ?? ""} />
      <SearchPicker
        label="Person"
        placeholder="Name, email or phone"
        chosen={chosen}
        onChoose={(option) => {
          setTerm("")
          setChosen(option)
        }}
        onClear={() => setChosen(null)}
        term={term}
        onTermChange={setTerm}
        options={options}
        message={message()}
      />
    </FormDialog>
  )
}
