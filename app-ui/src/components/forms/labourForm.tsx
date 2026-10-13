import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormDatePicker } from '@/components/formSheet'
import { SiteAutocomplete, type SiteOption } from '@/components/siteAutocomplete'
import { type LabourRecord } from '@/config/columns/labourColumns'
import { toInputDate, fromInputDate } from '@/lib/dateUtils'

interface LabourFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: LabourRecord | null
  nextId: number
  onSave: (record: LabourRecord) => void
}

const BLANK = {
  date: '', labour: '', noOfLabour: '', work: '', ratePerDay: '', siteName: '',
}

export function LabourForm({ open, onOpenChange, mode, initialData, nextId, onSave }: LabourFormProps) {
  const [fields, setFields] = useState(BLANK)
  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!open) return
    if (mode !== 'add' && initialData) {
      setFields({
        date: toInputDate(initialData.date),
        labour: initialData.labour,
        noOfLabour: String(initialData.noOfLabour ?? ''),
        work: initialData.work ?? '',
        ratePerDay: initialData.ratePerDay != null ? String(initialData.ratePerDay) : '',
        siteName: initialData.siteName ?? '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const noOfLabour = parseFloat(fields.noOfLabour)
  const ratePerDay = parseFloat(fields.ratePerDay)
  const payment = !isNaN(noOfLabour) && !isNaN(ratePerDay)
    ? parseFloat((noOfLabour * ratePerDay).toFixed(2))
    : null
  const fmt = (v: number | null) => v != null ? `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'

  const isValid = !!(fields.date && fields.labour.trim())

  function handleSave() {
    if (!isValid) return
    const record: LabourRecord = {
      id: mode === 'edit' ? initialData!.id : nextId,
      date: fromInputDate(fields.date),
      labour: fields.labour,
      noOfLabour: isNaN(noOfLabour) ? null : noOfLabour,
      work: fields.work || null,
      ratePerDay: isNaN(ratePerDay) ? null : ratePerDay,
      payment,
      siteName: fields.siteName || null,
    }
    onSave(record)
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Labour Payment' : mode === 'view' ? 'View Labour Payment' : 'Edit Labour Payment'}
      onSave={handleSave}
      saveDisabled={!isValid}
      readOnly={isReadOnly}
    >
      <Field label="Date" required>
        <FormDatePicker value={fields.date} onChange={(v) => setFields(p => ({ ...p, date: v }))} disabled={isReadOnly} />
      </Field>
      <Field label="Labour Type" required>
        <FormInput value={fields.labour} onChange={set('labour')} placeholder="e.g. Mason, Helper" disabled={isReadOnly} />
      </Field>
      <Field label="Number of Labour">
        <FormInput type="number" min="1" step="1" value={fields.noOfLabour} onChange={set('noOfLabour')} placeholder="0" disabled={isReadOnly} />
      </Field>
      <Field label="Work Description">
        <FormInput value={fields.work} onChange={set('work')} placeholder="Work done" disabled={isReadOnly} />
      </Field>
      <Field label="Rate per Day (₹)">
        <FormInput type="number" min="0" step="0.01" value={fields.ratePerDay} onChange={set('ratePerDay')} placeholder="0.00" disabled={isReadOnly} />
      </Field>
      <Field label="Site Name">
        <SiteAutocomplete
          value={fields.siteName}
          onChange={(v) => setFields(prev => ({ ...prev, siteName: v }))}
          onSelectSite={(site: SiteOption) => setFields(prev => ({ ...prev, siteName: site.name }))}
          placeholder="Site name"
          disabled={isReadOnly}
        />
      </Field>

      <div className="rounded-md border bg-muted/40 px-3 py-3">
        <p className="text-xs font-medium text-muted-foreground mb-2">Calculated</p>
        <Field label="Payment (no. × rate/day)">
          <FormInput value={fmt(payment)} disabled />
        </Field>
      </div>
    </FormSheet>
  )
}
