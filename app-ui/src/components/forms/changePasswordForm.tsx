import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { FormSheet, Field, FormInput } from '@/components/formSheet'
import { cn } from '@/lib/utils'

interface ChangePasswordFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (currentPassword: string, newPassword: string) => Promise<void>
}

const BLANK = { current: '', next: '', confirm: '' }

function PasswordField({ value, onChange, autoComplete, placeholder }: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  autoComplete: string
  placeholder?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <FormInput
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow(v => !v)}
        className={cn(
          'absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors',
        )}
        tabIndex={-1}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function ChangePasswordForm({ open, onOpenChange, onSave }: ChangePasswordFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setFields(BLANK)
      setError(null)
    }
  }, [open])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFields(prev => ({ ...prev, [k]: e.target.value }))
    setError(null)
  }

  const canSave = fields.current.length > 0 && fields.next.length >= 8 && fields.next === fields.confirm

  async function handleSave() {
    if (!canSave) {
      if (fields.next.length > 0 && fields.next.length < 8) setError('New password must be at least 8 characters')
      else if (fields.next !== fields.confirm) setError('New passwords do not match')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(fields.current, fields.next)
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Change Password"
      description="Choose a strong password you don't use elsewhere."
      onSave={handleSave}
      saveDisabled={saving}
    >
      <Field label="Current Password" required>
        <PasswordField value={fields.current} onChange={set('current')} autoComplete="current-password" />
      </Field>
      <Field label="New Password" required hint="At least 8 characters">
        <PasswordField value={fields.next} onChange={set('next')} autoComplete="new-password" />
      </Field>
      <Field label="Confirm New Password" required>
        <PasswordField value={fields.confirm} onChange={set('confirm')} autoComplete="new-password" />
      </Field>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FormSheet>
  )
}
