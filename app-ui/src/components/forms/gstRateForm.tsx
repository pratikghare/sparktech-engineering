import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect } from '@/components/formSheet'
import { type GstRateRecord } from '@/config/columns/gstRatesColumns'

interface GstRateFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  initialData?: GstRateRecord | null
  nextId: number
  onSave: (record: GstRateRecord) => void
}

const BLANK = { rate: '', type: 'CGST+SGST' }

export function GstRateForm({ open, onOpenChange, mode, initialData, nextId, onSave }: GstRateFormProps) {
  const [fields, setFields] = useState(BLANK)

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && initialData) {
      setFields({ rate: String(initialData.rate), type: initialData.type })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const rate = parseFloat(fields.rate)
  const isIgst = fields.type === 'IGST'
  const halfRate = !isNaN(rate) ? rate / 2 : null

  function handleSave() {
    if (!fields.rate || isNaN(rate) || rate <= 0) return
    onSave({
      id: mode === 'edit' ? initialData!.id : nextId,
      rate,
      type: fields.type,
      cgstRate: isIgst ? 0 : (halfRate ?? 0),
      sgstRate: isIgst ? 0 : (halfRate ?? 0),
      igstRate: isIgst ? rate : 0,
    })
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New GST Rate' : 'Edit GST Rate'}
      onSave={handleSave}
    >
      <Field label="GST Rate (%)" required>
        <FormInput
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={fields.rate}
          onChange={set('rate')}
          placeholder="e.g. 18"
        />
      </Field>
      <Field label="Type" required>
        <FormSelect value={fields.type} onChange={set('type')}>
          <option value="CGST+SGST">CGST + SGST (intra-state)</option>
          <option value="IGST">IGST (inter-state)</option>
        </FormSelect>
      </Field>

      <div className="rounded-md border bg-muted/40 px-3 py-3 flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground mb-0.5">Breakdown</p>
        {isIgst ? (
          <Field label="IGST Rate">
            <FormInput value={!isNaN(rate) ? `${rate}%` : '—'} disabled />
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Field label={`CGST (${halfRate ?? '?'}%)`}>
              <FormInput value={halfRate != null ? `${halfRate}%` : '—'} disabled />
            </Field>
            <Field label={`SGST (${halfRate ?? '?'}%)`}>
              <FormInput value={halfRate != null ? `${halfRate}%` : '—'} disabled />
            </Field>
          </div>
        )}
      </div>
    </FormSheet>
  )
}
