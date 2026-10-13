import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect } from '@/components/formSheet'
import { type ItemRecord } from '@/config/columns/itemsColumns'

interface ItemFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: ItemRecord | null
  nextId: number
  onSave: (record: ItemRecord) => void
}

const BLANK = { name: '', category: 'Material' }

export function ItemForm({ open, onOpenChange, mode, initialData, nextId, onSave }: ItemFormProps) {
  const [fields, setFields] = useState(BLANK)

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && initialData) {
      setFields({ name: initialData.name, category: initialData.category })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  function handleSave() {
    if (!fields.name.trim()) return
    onSave({
      id: mode === 'edit' ? initialData!.id : nextId,
      name: fields.name.trim(),
      category: fields.category,
    })
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Item' : 'Edit Item'}
      onSave={handleSave}
    >
      <Field label="Item / Material Name" required>
        <FormInput value={fields.name} onChange={set('name')} placeholder="e.g. Binding Wire" />
      </Field>
      <Field label="Category" required>
        <FormSelect value={fields.category} onChange={set('category')}>
          <option value="Material">Material</option>
          <option value="Expense">Expense</option>
        </FormSelect>
      </Field>
    </FormSheet>
  )
}
