import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect } from '@/components/formSheet'
import { Checkbox } from '@/components/ui/checkbox'
import { type RoleRecord, type Permission } from '@/config/columns/rolesColumns'

interface RoleFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: RoleRecord | null
  allPermissions: Permission[]
  onSave: (fields: { name: string; description: string; status: string; codes: string[] }) => Promise<void>
}

const BLANK = { name: '', description: '', status: 'ACTIVE' }

export function RoleForm({ open, onOpenChange, mode, initialData, allPermissions, onSave }: RoleFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [codes, setCodes] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const isReadOnly = mode === 'view'
  const isFullAccess = mode !== 'add' && initialData?.permissions.some(p => p.code === '*')

  useEffect(() => {
    if (!open) return
    if (mode !== 'add' && initialData) {
      setFields({
        name: initialData.name,
        description: initialData.description ?? '',
        status: initialData.status,
      })
      setCodes(initialData.permissions.filter(p => p.code !== '*').map(p => p.code))
    } else {
      setFields(BLANK)
      setCodes([])
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  function toggleCode(code: string, checked: boolean) {
    setCodes(prev => checked ? [...prev, code] : prev.filter(c => c !== code))
  }

  const isValid = !!fields.name.trim()

  async function handleSave() {
    if (!isValid) return
    setSaving(true)
    try {
      await onSave({ name: fields.name.trim(), description: fields.description.trim(), status: fields.status, codes })
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Role' : mode === 'view' ? 'View Role' : 'Edit Role'}
      onSave={handleSave}
      saveDisabled={!isValid || saving}
      readOnly={isReadOnly}
    >
      <Field label="Role Name" required>
        <FormInput value={fields.name} onChange={set('name')} placeholder="e.g. SUPERVISOR" disabled={isReadOnly} className="font-mono uppercase" />
      </Field>
      <Field label="Description">
        <FormInput value={fields.description} onChange={set('description')} placeholder="What this role is for" disabled={isReadOnly} />
      </Field>
      <Field label="Status">
        <FormSelect value={fields.status} onChange={set('status')} disabled={isReadOnly}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </FormSelect>
      </Field>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-foreground">Permissions</label>
        {isFullAccess ? (
          <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            This role has Full Access — all permissions are implicitly granted and cannot be edited individually.
          </p>
        ) : (
          <div className="flex max-h-64 flex-col gap-0.5 overflow-y-auto rounded-md border p-2">
            {allPermissions.map(p => (
              <label
                key={p.code}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
              >
                <Checkbox
                  checked={codes.includes(p.code)}
                  onCheckedChange={(checked) => toggleCode(p.code, !!checked)}
                  disabled={isReadOnly}
                />
                <span className="flex-1">{p.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{p.code}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </FormSheet>
  )
}
