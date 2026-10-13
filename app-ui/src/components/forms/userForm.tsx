import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { FormSheet, Field, FormInput, FormSelect } from '@/components/formSheet'
import { type UserRecord } from '@/config/columns/usersColumns'
import { cn } from '@/lib/utils'

interface RoleOption {
  id: number
  name: string
}

interface UserFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: UserRecord | null
  roles: RoleOption[]
  onSave: (fields: {
    firstName: string; lastName: string; email: string; phone: string; designation: string
    roleId: number; status: string; password: string
  }) => Promise<void>
}

const BLANK = { firstName: '', lastName: '', email: '', phone: '', designation: '', roleId: '', status: 'ACTIVE', password: '' }

export function UserForm({ open, onOpenChange, mode, initialData, roles, onSave }: UserFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isReadOnly = mode === 'view'
  const isEdit = mode === 'edit'

  useEffect(() => {
    if (!open) return
    setError(null)
    if (mode !== 'add' && initialData) {
      setFields({
        firstName: initialData.firstName,
        lastName: initialData.lastName,
        email: initialData.email,
        phone: initialData.phone ?? '',
        designation: initialData.designation ?? '',
        roleId: String(initialData.roleId),
        status: initialData.status,
        password: '',
      })
    } else {
      setFields({ ...BLANK, roleId: roles[0] ? String(roles[0].id) : '' })
    }
  }, [open, mode, initialData, roles])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const isValid = !!(
    fields.firstName.trim() && fields.lastName.trim() && fields.roleId &&
    (isEdit || (fields.email.trim() && fields.password.length >= 8))
  )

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
        roleId: Number(fields.roleId),
        status: fields.status,
        password: fields.password,
      })
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to save user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New User' : mode === 'view' ? 'View User' : 'Edit User'}
      onSave={handleSave}
      saveDisabled={!isValid || saving}
      readOnly={isReadOnly}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="First Name" required>
          <FormInput value={fields.firstName} onChange={set('firstName')} placeholder="First name" disabled={isReadOnly} />
        </Field>
        <Field label="Last Name" required>
          <FormInput value={fields.lastName} onChange={set('lastName')} placeholder="Last name" disabled={isReadOnly} />
        </Field>
      </div>
      <Field label="Login Email" required hint={isEdit ? 'Login email cannot be changed' : undefined}>
        <FormInput type="email" value={fields.email} onChange={set('email')} placeholder="name@company.com" disabled={isReadOnly || isEdit} />
      </Field>
      <Field label="Phone">
        <FormInput value={fields.phone} onChange={set('phone')} placeholder="Phone number" disabled={isReadOnly} />
      </Field>
      <Field label="Designation">
        <FormInput value={fields.designation} onChange={set('designation')} placeholder="e.g. Site Engineer" disabled={isReadOnly} />
      </Field>
      <Field label="Role" required>
        <FormSelect value={fields.roleId} onChange={set('roleId')} disabled={isReadOnly}>
          {roles.map(r => (
            <option key={r.id} value={String(r.id)}>{r.name}</option>
          ))}
        </FormSelect>
      </Field>
      {isEdit && (
        <Field label="Status">
          <FormSelect value={fields.status} onChange={set('status')} disabled={isReadOnly}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </FormSelect>
        </Field>
      )}
      {!isEdit && !isReadOnly && (
        <Field label="Initial Password" required hint="At least 8 characters — the user can change it later from My Profile">
          <div className="relative">
            <FormInput
              type={showPassword ? 'text' : 'password'}
              value={fields.password}
              onChange={set('password')}
              placeholder="••••••••"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className={cn('absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors')}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FormSheet>
  )
}
