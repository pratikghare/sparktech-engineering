import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { EmployeeAutocomplete } from '@/components/employeeAutocomplete'
import { type AttendanceRecord } from '@/config/columns/attendanceColumns'

interface AttendanceFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: AttendanceRecord | null
  onSave: (fields: { employeeId: string; date: string; status: string; remarks: string }) => Promise<void>
}

const BLANK = { employeeId: '', employeeName: '', date: '', status: 'PRESENT', remarks: '' }

function toIsoDate(ddmmyyyy: string): string {
  const [dd, mm, yyyy] = ddmmyyyy.split('.')
  return `${yyyy}-${mm}-${dd}`
}

function fromIsoDate(iso: string): string {
  const d = parseISO(iso)
  return format(d, 'dd.MM.yyyy')
}

export function AttendanceForm({ open, onOpenChange, mode, initialData, onSave }: AttendanceFormProps) {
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
        date: initialData.date,
        status: initialData.status,
        remarks: initialData.remarks ?? '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, isEdit, initialData])

  const isValid = !!(fields.employeeId && fields.date)

  async function handleSave() {
    if (!isValid) return
    setSaving(true)
    setError(null)
    try {
      await onSave({
        employeeId: fields.employeeId,
        date: fields.date,
        status: fields.status,
        remarks: fields.remarks.trim(),
      })
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to save attendance')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'Mark Attendance' : 'Edit Attendance'}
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
      <Field label="Date" required>
        <FormDatePicker
          value={fields.date ? toIsoDate(fields.date) : ''}
          onChange={(iso) => setFields(prev => ({ ...prev, date: iso ? fromIsoDate(iso) : '' }))}
        />
      </Field>
      <Field label="Status" required>
        <FormSelect value={fields.status} onChange={(e) => setFields(prev => ({ ...prev, status: e.target.value }))}>
          <option value="PRESENT">Present</option>
          <option value="ABSENT">Absent</option>
          <option value="HALF_DAY">Half Day</option>
          <option value="LEAVE">Leave</option>
          <option value="HOLIDAY">Holiday</option>
        </FormSelect>
      </Field>
      <Field label="Remarks">
        <FormInput value={fields.remarks} onChange={(e) => setFields(prev => ({ ...prev, remarks: e.target.value }))} placeholder="Optional notes" />
      </Field>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FormSheet>
  )
}
