import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { PartyAutocomplete, type PartyOption } from '@/components/partyAutocomplete'
import { SiteAutocomplete, type SiteOption } from '@/components/siteAutocomplete'
import { type SiteExpenseRecord } from '@/config/columns/siteExpensesColumns'
import { toInputDate, fromInputDate } from '@/lib/dateUtils'

interface SiteExpenseFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  initialData?: SiteExpenseRecord | null
  nextId: number
  onSave: (record: SiteExpenseRecord) => void
}

const BLANK = {
  date: '', partyName: '', item: '', qty: '', payment: '', gstInvoice: '', siteName: '',
}

export function SiteExpenseForm({ open, onOpenChange, mode, initialData, nextId, onSave }: SiteExpenseFormProps) {
  const [fields, setFields] = useState(BLANK)
  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!open) return
    if (mode !== 'add' && initialData) {
      setFields({
        date: toInputDate(initialData.date),
        partyName: initialData.partyName ?? '',
        item: initialData.item ?? '',
        qty: initialData.qty ?? '',
        payment: initialData.payment != null ? String(initialData.payment) : '',
        gstInvoice: initialData.gstInvoice ?? '',
        siteName: initialData.siteName ?? '',
      })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  const isValid = !!(fields.date && fields.item.trim())

  function handleSave() {
    if (!isValid) return
    const record: SiteExpenseRecord = {
      id: mode === 'edit' ? initialData!.id : nextId,
      date: fromInputDate(fields.date),
      partyName: fields.partyName || null,
      item: fields.item,
      qty: fields.qty || null,
      payment: fields.payment ? parseFloat(fields.payment) : null,
      gstInvoice: fields.gstInvoice,
      siteName: fields.siteName || null,
    }
    onSave(record)
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? 'New Site Expense' : mode === 'view' ? 'View Site Expense' : 'Edit Site Expense'}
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
      <Field label="Item / Description" required>
        <FormInput value={fields.item} onChange={set('item')} placeholder="Item purchased" disabled={isReadOnly} />
      </Field>
      <Field label="Quantity" hint="Include unit if applicable, e.g. '5 bags'">
        <FormInput value={fields.qty} onChange={set('qty')} placeholder="e.g. 5 bags" disabled={isReadOnly} />
      </Field>
      <Field label="Payment (₹)">
        <FormInput type="number" min="0" step="0.01" value={fields.payment} onChange={set('payment')} placeholder="0.00" disabled={isReadOnly} />
      </Field>
      <Field label="GST Invoice">
        <FormSelect value={fields.gstInvoice} onChange={set('gstInvoice')} disabled={isReadOnly}>
          <option value="">No</option>
          <option value="yes">Yes</option>
        </FormSelect>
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
