import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput } from '@/components/formSheet'
import { type SiteRecord } from '@/config/columns/sitesColumns'

interface SiteFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: SiteRecord | null
  nextId: number
  onSave: (record: SiteRecord) => void
}

export function SiteForm({ open, onOpenChange, mode, initialData, nextId, onSave }: SiteFormProps) {
  const [name, setName] = useState('')

  useEffect(() => {
    if (!open) return
    setName(mode === 'edit' && initialData ? initialData.name : '')
  }, [open, mode, initialData])

  function handleSave() {
    if (!name.trim()) return
    onSave({ id: mode === 'edit' ? initialData!.id : nextId, name: name.trim() })
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Site' : 'Edit Site'}
      onSave={handleSave}
    >
      <Field label="Site Name" required>
        <FormInput
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Slab, Foundation"
        />
      </Field>
    </FormSheet>
  )
}
