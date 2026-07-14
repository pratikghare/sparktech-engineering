import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { PartyAutocomplete, type PartyOption } from '@/components/partyAutocomplete'
import { SiteAutocomplete, type SiteOption } from '@/components/siteAutocomplete'
import { type MaterialInwardRecord } from '@/config/columns/materialInwardColumns'
import { toInputDate, fromInputDate } from '@/lib/dateUtils'

interface MaterialInwardFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: MaterialInwardRecord | null
  nextId: number
  onSave: (record: MaterialInwardRecord) => void
}

const BLANK = {
  date: '', partyName: '', description: '', qty: '', unit: 'NOS' as string,
  rate: '', payment: '', siteName: '',
}

export function MaterialInwardForm({ open, onOpenChange, mode, initialData, nextId, onSave }: MaterialInwardFormProps) {
  const [fields, setFields] = useState(BLANK)
  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!open) return
    if (mode !== 'add' && initialData) {
      setFields({
        date: toInputDate(initialData.date),
        partyName: initialData.partyName ?? '',
        description: initialData.description ?? '',
        qty: initialData.qty != null ? String(initialData.qty) : '',
        unit: initialData.unit ?? 'NOS',
        rate: initialData.rate != null ? String(initialData.rate) : '',
        payment: initialData.payment != null ? String(initialData.payment) : '',
        siteName: initialData.siteName ?? '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const isValid = !!(fields.date && fields.description.trim())

  function handleSave() {
    if (!isValid) return
    const record: MaterialInwardRecord = {
      id: mode === 'edit' ? initialData!.id : nextId,
      date: fromInputDate(fields.date),
      partyName: fields.partyName || null,
      description: fields.description,
      qty: fields.qty ? parseFloat(fields.qty) : null,
      unit: fields.unit || null,
      rate: fields.rate ? parseFloat(fields.rate) : null,
      payment: fields.payment ? parseFloat(fields.payment) : null,
      siteName: fields.siteName || null,
    }
    onSave(record)
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Material Inward' : mode === 'view' ? 'View Material Inward' : 'Edit Material Inward'}
      onSave={handleSave}
      saveDisabled={!isValid}
      readOnly={isReadOnly}
    >
      <Field label="Date" required>
        <FormDatePicker value={fields.date} onChange={(v) => setFields(p => ({ ...p, date: v }))} disabled={isReadOnly} />
      </Field>
      <Field label="Party Name">
        <PartyAutocomplete
          value={fields.partyName}
          onChange={(v) => setFields(prev => ({ ...prev, partyName: v }))}
          onSelectParty={(party: PartyOption) => setFields(prev => ({ ...prev, partyName: party.name }))}
          placeholder="Supplier name"
          disabled={isReadOnly}
        />
      </Field>
      <Field label="Description" required>
        <FormInput value={fields.description} onChange={set('description')} placeholder="Material description" disabled={isReadOnly} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity">
          <FormInput type="number" min="0" step="0.001" value={fields.qty} onChange={set('qty')} placeholder="0" disabled={isReadOnly} />
        </Field>
        <Field label="Unit">
          <FormSelect value={fields.unit} onChange={set('unit')} disabled={isReadOnly}>
            <option value="NOS">NOS</option>
            <option value="KG">KG</option>
            <option value="BRASS">BRASS</option>
            <option value="MT">MT</option>
            <option value="SFT">SFT</option>
            <option value="RFT">RFT</option>
          </FormSelect>
        </Field>
      </div>
      <Field label="Rate (₹)">
        <FormInput type="number" min="0" step="0.01" value={fields.rate} onChange={set('rate')} placeholder="0.00" disabled={isReadOnly} />
      </Field>
      <Field label="Amount Paid (₹)">
        <FormInput type="number" min="0" step="0.01" value={fields.payment} onChange={set('payment')} placeholder="0.00" disabled={isReadOnly} />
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
    </FormSheet>
  )
}
