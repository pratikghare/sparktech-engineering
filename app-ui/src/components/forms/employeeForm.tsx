import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect } from '@/components/formSheet'
import { SiteAutocomplete } from '@/components/siteAutocomplete'
import { type EmployeeRecord } from '@/config/columns/employeesColumns'

interface EmployeeFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: EmployeeRecord | null
  nextId: string
  onSave: (fields: {
    firstName: string; lastName: string; email: string; phone: string
    designation: string; siteName: string; status: string
  }) => Promise<void>
}

const BLANK = { firstName: '', lastName: '', email: '', phone: '', designation: '', siteName: '', status: 'ACTIVE' }

export function EmployeeForm({ open, onOpenChange, mode, initialData, nextId, onSave }: EmployeeFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const isEdit = mode === 'edit'

  useEffect(() => {
    if (!open) return
    setError(null)
    if (isEdit && initialData) {
      setFields({
        firstName: initialData.firstName,
        lastName: initialData.lastName,
        email: initialData.email ?? '',
        phone: initialData.phone ?? '',
        designation: initialData.designation ?? '',
        siteName: initialData.siteName ?? '',
        status: initialData.status,
      })
    } else {
      setFields(BLANK)
    }
  }, [open, isEdit, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const isValid = !!(fields.firstName.trim() && fields.lastName.trim())

  async function handleSave() {
    if (!isValid) return
    setSaving(true)
    setError(null)
    try {
      await onSave({
        firstName: fields.firstName.trim(),
        lastName: fields.lastName.trim(),
        email: fields.email.trim(),
        phone: fields.phone.trim(),
        designation: fields.designation.trim(),
        siteName: fields.siteName.trim(),
        status: fields.status,
      })
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to save employee')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Employee' : 'Edit Employee'}
      description={mode === 'add' ? `Employee ID: ${nextId}` : `Employee ID: ${initialData?.id}`}
      onSave={handleSave}
      saveDisabled={!isValid || saving}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="First Name" required>
          <FormInput value={fields.firstName} onChange={set('firstName')} placeholder="First name" />
        </Field>
        <Field label="Last Name" required>
          <FormInput value={fields.lastName} onChange={set('lastName')} placeholder="Last name" />
        </Field>
      </div>
      <Field label="Email">
        <FormInput type="email" value={fields.email} onChange={set('email')} placeholder="name@company.com" />
      </Field>
      <Field label="Phone">
        <FormInput value={fields.phone} onChange={set('phone')} placeholder="Phone number" />
      </Field>
      <Field label="Designation">
        <FormInput value={fields.designation} onChange={set('designation')} placeholder="e.g. Site Engineer" />
      </Field>
      <Field label="Site">
        <SiteAutocomplete
          value={fields.siteName}
          onChange={(v) => setFields(prev => ({ ...prev, siteName: v }))}
          onSelectSite={(site) => setFields(prev => ({ ...prev, siteName: site.name }))}
          placeholder="Search sites..."
        />
      </Field>
      {isEdit && (
        <Field label="Status">
          <FormSelect value={fields.status} onChange={set('status')}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </FormSelect>
        </Field>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FormSheet>
  )
}
