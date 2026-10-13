import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { EmployeeAutocomplete } from '@/components/employeeAutocomplete'
import { type LeaveRequestRecord } from '@/config/columns/leaveRequestsColumns'

interface LeaveRequestFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: LeaveRequestRecord | null
  onSave: (fields: { employeeId: string; leaveType: string; startDate: string; endDate: string; reason: string }) => Promise<void>
}

const BLANK = { employeeId: '', employeeName: '', leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' }

function toIsoDate(ddmmyyyy: string): string {
  const [dd, mm, yyyy] = ddmmyyyy.split('.')
  return `${yyyy}-${mm}-${dd}`
}

function fromIsoDate(iso: string): string {
  return format(parseISO(iso), 'dd.MM.yyyy')
}

export function LeaveRequestForm({ open, onOpenChange, mode, initialData, onSave }: LeaveRequestFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const isEdit = mode === 'edit'

  useEffect(() => {
    if (!open) return
    setError(null)
    if (isEdit && initialData) {
      setFields({
        employeeId: initialData.employeeId,
        employeeName: initialData.employeeName,
        leaveType: initialData.leaveType,
        startDate: initialData.startDate,
        endDate: initialData.endDate,
        reason: initialData.reason ?? '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, isEdit, initialData])

  const isValid = !!(fields.employeeId && fields.startDate && fields.endDate)

  async function handleSave() {
    if (!isValid) return
    setSaving(true)
    setError(null)
    try {
      await onSave({
        employeeId: fields.employeeId,
        leaveType: fields.leaveType,
        startDate: fields.startDate,
        endDate: fields.endDate,
        reason: fields.reason.trim(),
      })
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to save leave request')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Leave Request' : 'Edit Leave Request'}
      onSave={handleSave}
      saveDisabled={!isValid || saving}
    >
      <Field label="Employee" required>
        <EmployeeAutocomplete
          value={fields.employeeName}
          onChange={(v) => setFields(prev => ({ ...prev, employeeName: v, employeeId: '' }))}
          onSelectEmployee={(emp) => setFields(prev => ({ ...prev, employeeName: `${emp.firstName} ${emp.lastName}`, employeeId: emp.id }))}
          placeholder="Search employees..."
        />
      </Field>
      <Field label="Leave Type" required>
        <FormSelect value={fields.leaveType} onChange={(e) => setFields(prev => ({ ...prev, leaveType: e.target.value }))}>
          <option value="CASUAL">Casual</option>
          <option value="SICK">Sick</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Unpaid</option>
        </FormSelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start Date" required>
          <FormDatePicker
            value={fields.startDate ? toIsoDate(fields.startDate) : ''}
            onChange={(iso) => setFields(prev => ({ ...prev, startDate: iso ? fromIsoDate(iso) : '' }))}
          />
        </Field>
        <Field label="End Date" required>
          <FormDatePicker
            value={fields.endDate ? toIsoDate(fields.endDate) : ''}
            onChange={(iso) => setFields(prev => ({ ...prev, endDate: iso ? fromIsoDate(iso) : '' }))}
          />
        </Field>
      </div>
      <Field label="Reason">
        <FormInput value={fields.reason} onChange={(e) => setFields(prev => ({ ...prev, reason: e.target.value }))} placeholder="Optional reason" />
      </Field>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FormSheet>
  )
}
