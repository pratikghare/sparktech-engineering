import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput } from '@/components/formSheet'
import { type PartyRecord } from '@/config/columns/partiesColumns'

interface PartyFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: PartyRecord | null
  nextId: number
  onSave: (record: PartyRecord) => void
}

const BLANK = { name: '', gstin: '' }

export function PartyForm({ open, onOpenChange, mode, initialData, nextId, onSave }: PartyFormProps) {
  const [fields, setFields] = useState(BLANK)

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && initialData) {
      setFields({ name: initialData.name, gstin: initialData.gstin ?? '' })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  function handleSave() {
    if (!fields.name.trim()) return
    onSave({
      id: mode === 'edit' ? initialData!.id : nextId,
      name: fields.name.trim(),
      gstin: fields.gstin.trim().toUpperCase(),
    })
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Party' : 'Edit Party'}
      onSave={handleSave}
    >
      <Field label="Party Name" required>
        <FormInput value={fields.name} onChange={set('name')} placeholder="e.g. Acme Pvt. Ltd" />
      </Field>
      <Field label="GSTIN" hint="15-character GST Identification Number">
        <FormInput
          value={fields.gstin}
          onChange={set('gstin')}
          placeholder="27XXXXXXXXXXXXX"
          maxLength={15}
          className="font-mono uppercase"
        />
      </Field>
    </FormSheet>
  )
}
