import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { PartyAutocomplete, type PartyOption } from '@/components/partyAutocomplete'
import { type OutwardChallanRecord } from '@/config/columns/outwardChallanColumns'
import { toInputDate, fromInputDate } from '@/lib/dateUtils'

interface OutwardChallanFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: OutwardChallanRecord | null
  nextId: number
  nextChallanNo: number
  onSave: (record: OutwardChallanRecord) => void
}

const BLANK = {
  date: '', description: '', qty: '', thickness: '3MM' as string,
  partyName: '', inputWtPerPc: '', rate: '',
}

export function OutwardChallanForm({ open, onOpenChange, mode, initialData, nextId, nextChallanNo, onSave }: OutwardChallanFormProps) {
  const [fields, setFields] = useState(BLANK)
  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!open) return
    if (mode !== 'add' && initialData) {
      setFields({
        date: toInputDate(initialData.date),
        description: initialData.description ?? '',
        qty: initialData.qty != null ? String(initialData.qty) : '',
        thickness: initialData.thickness ?? '3MM',
        partyName: initialData.partyName ?? '',
        inputWtPerPc: initialData.inputWtPerPc != null ? String(initialData.inputWtPerPc) : '',
        rate: initialData.rate != null ? String(initialData.rate) : '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const qty = parseFloat(fields.qty)
  const inputWtPerPc = parseFloat(fields.inputWtPerPc)
  const rate = parseFloat(fields.rate)
  const totalWt = !isNaN(qty) && !isNaN(inputWtPerPc)
    ? parseFloat((qty * inputWtPerPc).toFixed(3))
    : null
  const total = totalWt != null && !isNaN(rate)
    ? parseFloat((totalWt * rate).toFixed(2))
    : null
  const fmt = (v: number | null, prefix = '') => v != null ? `${prefix}${v.toLocaleString('en-IN')}` : '—'

  const isValid = !!(fields.date && fields.description.trim() && fields.partyName.trim())

  function handleSave() {
    if (!isValid) return
    const record: OutwardChallanRecord = {
      id: mode !== 'add' ? initialData!.id : nextId,
      challanNo: mode !== 'add' ? initialData!.challanNo : nextChallanNo,
      date: fromInputDate(fields.date),
      description: fields.description,
      qty: isNaN(qty) ? null : qty,
      thickness: fields.thickness || null,
      partyName: fields.partyName,
      inputWtPerPc: isNaN(inputWtPerPc) ? null : inputWtPerPc,
      totalWt,
      rate: isNaN(rate) ? null : rate,
      total,
    }
    onSave(record)
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Outward Challan' : mode === 'view' ? 'View Outward Challan' : 'Edit Outward Challan'}
      onSave={handleSave}
      saveDisabled={!isValid}
      readOnly={isReadOnly}
    >
      {mode !== 'add' && (
        <Field label="Challan No.">
          <FormInput value={String(initialData?.challanNo ?? '')} disabled />
        </Field>
      )}
      <Field label="Date" required>
        <FormDatePicker value={fields.date} onChange={(v) => setFields(p => ({ ...p, date: v }))} disabled={isReadOnly} />
      </Field>
      <Field label="Party Name" required>
        <PartyAutocomplete
          value={fields.partyName}
          onChange={(v) => setFields(prev => ({ ...prev, partyName: v }))}
          onSelectParty={(party: PartyOption) => setFields(prev => ({ ...prev, partyName: party.name }))}
          placeholder="Party name"
          disabled={isReadOnly}
        />
      </Field>
      <Field label="Description" required>
        <FormInput value={fields.description} onChange={set('description')} placeholder="Part description" disabled={isReadOnly} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity (pcs)">
          <FormInput type="number" min="0" step="1" value={fields.qty} onChange={set('qty')} placeholder="0" disabled={isReadOnly} />
        </Field>
        <Field label="Thickness">
          <FormSelect value={fields.thickness} onChange={set('thickness')} disabled={isReadOnly}>
            <option value="2.5MM">2.5 MM</option>
            <option value="3MM">3 MM</option>
            <option value="4MM">4 MM</option>
            <option value="5MM">5 MM</option>
            <option value="6MM">6 MM</option>
            <option value="8MM">8 MM</option>
          </FormSelect>
        </Field>
      </div>
      <Field label="Input Wt / Pc (kg)">
        <FormInput type="number" min="0" step="0.001" value={fields.inputWtPerPc} onChange={set('inputWtPerPc')} placeholder="0.000" disabled={isReadOnly} />
      </Field>
      <Field label="Rate (₹/kg)">
        <FormInput type="number" min="0" step="0.01" value={fields.rate} onChange={set('rate')} placeholder="0.00" disabled={isReadOnly} />
      </Field>

      <div className="rounded-md border bg-muted/40 px-3 py-3 flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground mb-0.5">Calculated fields</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Total Wt (qty × wt/pc)">
            <FormInput value={fmt(totalWt)} disabled />
          </Field>
          <Field label="Total (₹)">
            <FormInput value={fmt(total, '₹')} disabled />
          </Field>
        </div>
      </div>
    </FormSheet>
  )
}
