import { useEffect, useState } from 'react'
import { FormSheet, Field, FormInput, FormSelect, FormDatePicker } from '@/components/formSheet'
import { PartyAutocomplete, type PartyOption } from '@/components/partyAutocomplete'
import { type SalesRecord } from '@/config/columns/salesColumns'
import { toInputDate, fromInputDate, calcFyYear } from '@/lib/dateUtils'

type GstKey = 'gst-5' | 'gst-12' | 'gst-18' | 'gst-28' | 'igst-18'

function computeGst(taxable: number | null, gstKey: GstKey) {
  if (taxable == null || isNaN(taxable)) {
    return { gstRate: null, cgst: null, sgst: null, igst: null, totalAmount: null }
  }
  const rateMap: Record<GstKey, number> = {
    'gst-5': 5, 'gst-12': 12, 'gst-18': 18, 'gst-28': 28, 'igst-18': 18,
  }
  const rate = rateMap[gstKey]
  const isIgst = gstKey === 'igst-18'
  const tax = parseFloat(((taxable * rate) / 100).toFixed(2))
  return {
    gstRate: rate,
    cgst: isIgst ? null : parseFloat((tax / 2).toFixed(2)),
    sgst: isIgst ? null : parseFloat((tax / 2).toFixed(2)),
    igst: isIgst ? tax : null,
    totalAmount: parseFloat((taxable + tax).toFixed(2)),
  }
}

interface SaleFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit' | 'view'
  entityLabel: string
  initialData?: SalesRecord | null
  nextId: number
  onSave: (record: SalesRecord) => void
}

const BLANK = {
  date: '', billNo: '', partyName: '', gstin: '', hsnSac: '',
  taxableAmount: '', gstKey: 'gst-18' as GstKey,
}

export function SaleForm({ open, onOpenChange, mode, entityLabel, initialData, nextId, onSave }: SaleFormProps) {
  const [fields, setFields] = useState(BLANK)
  const [gstLocked, setGstLocked] = useState(false)
  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!open) return
    setGstLocked(false)
    if (mode !== 'add' && initialData) {
      let gstKey: GstKey = 'gst-18'
      if (initialData.igst != null && initialData.igst > 0) gstKey = 'igst-18'
      else if (initialData.gstRate === 5)  gstKey = 'gst-5'
      else if (initialData.gstRate === 12) gstKey = 'gst-12'
      else if (initialData.gstRate === 28) gstKey = 'gst-28'
      setFields({
        date: toInputDate(initialData.date),
        billNo: initialData.billNo,
        partyName: initialData.partyName,
        gstin: initialData.gstin ?? '',
        hsnSac: initialData.hsnSac ?? '',
        taxableAmount: initialData.taxableAmount != null ? String(initialData.taxableAmount) : '',
        gstKey,
      })
    } else {
      setFields(BLANK)
    }
  }, [open, mode, initialData])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields(prev => ({ ...prev, [k]: e.target.value }))

  function handlePartyNameChange(value: string) {
    setFields(prev => ({ ...prev, partyName: value }))
    setGstLocked(false)
  }

  function handleSelectParty(party: PartyOption) {
    setFields(prev => ({ ...prev, partyName: party.name, gstin: party.gstin ?? '' }))
    setGstLocked(!!party.gstin)
  }

  const taxable = fields.taxableAmount ? parseFloat(fields.taxableAmount) : null
  const computed = computeGst(taxable, fields.gstKey as GstKey)
  const fyYear = calcFyYear(fromInputDate(fields.date))

  const halfRateMap: Record<GstKey, number> = {
    'gst-5': 2.5, 'gst-12': 6, 'gst-18': 9, 'gst-28': 14, 'igst-18': 18,
  }
  const halfRate = halfRateMap[fields.gstKey as GstKey]

  const isValid = !!(fields.date && fields.billNo.trim() && fields.partyName.trim() && fields.taxableAmount)

  function handleSave() {
    if (!isValid) return
    const record: SalesRecord = {
      id: mode === 'edit' ? initialData!.id : nextId,
      billNo: fields.billNo,
      date: fromInputDate(fields.date),
      partyName: fields.partyName,
      gstin: fields.gstin || null as unknown as string,
      hsnSac: fields.hsnSac || null as unknown as string,
      taxableAmount: taxable,
      cgst: computed.cgst,
      sgst: computed.sgst,
      igst: computed.igst,
      totalAmount: computed.totalAmount,
      gstRate: computed.gstRate,
      fyYear,
    }
    onSave(record)
    onOpenChange(false)
  }

  const fmt = (v: number | null) => v != null ? `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'add' ? `New ${entityLabel}` : mode === 'view' ? `View ${entityLabel}` : `Edit ${entityLabel}`}
      onSave={handleSave}
      saveDisabled={!isValid}
      readOnly={isReadOnly}
    >
      <Field label="Date" required>
        <FormDatePicker value={fields.date} onChange={(v) => setFields(p => ({ ...p, date: v }))} disabled={isReadOnly} />
      </Field>
      <Field label="Bill / Invoice No." required>
        <FormInput value={fields.billNo} onChange={set('billNo')} placeholder="e.g. INV-001" disabled={isReadOnly} />
      </Field>
      <Field label="Party Name" required>
        <PartyAutocomplete
          value={fields.partyName}
          onChange={handlePartyNameChange}
          onSelectParty={handleSelectParty}
          placeholder="Party name"
          disabled={isReadOnly}
        />
      </Field>
      <Field label="GSTIN" hint={gstLocked ? 'From party master — change party name to edit' : undefined}>
        <FormInput value={fields.gstin} onChange={set('gstin')} placeholder="27XXXXX..." disabled={isReadOnly || gstLocked} />
      </Field>
      <Field label="HSN / SAC Code">
        <FormInput value={fields.hsnSac} onChange={set('hsnSac')} placeholder="e.g. 7326" disabled={isReadOnly} />
      </Field>
      <Field label="Taxable Amount (₹)" required>
        <FormInput
          type="number"
          min="0"
          step="0.01"
          value={fields.taxableAmount}
          onChange={set('taxableAmount')}
          placeholder="0.00"
          disabled={isReadOnly}
        />
      </Field>
      <Field label="GST Type" required>
        <FormSelect value={fields.gstKey} onChange={set('gstKey')} disabled={isReadOnly}>
          <option value="gst-5">GST 5%</option>
          <option value="gst-12">GST 12%</option>
          <option value="gst-18">GST 18%</option>
          <option value="gst-28">GST 28%</option>
          <option value="igst-18">IGST 18%</option>
        </FormSelect>
      </Field>

      <div className="rounded-md border bg-muted/40 px-3 py-3 flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground mb-0.5">Calculated fields</p>
        {fields.gstKey !== 'igst-18' ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label={`CGST (${halfRate}%)`}>
              <FormInput value={fmt(computed.cgst)} disabled />
            </Field>
            <Field label={`SGST (${halfRate}%)`}>
              <FormInput value={fmt(computed.sgst)} disabled />
            </Field>
          </div>
        ) : (
          <Field label="IGST (18%)">
            <FormInput value={fmt(computed.igst)} disabled />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Total Amount">
            <FormInput value={fmt(computed.totalAmount)} disabled />
          </Field>
          <Field label="FY Year">
            <FormInput value={fyYear || '—'} disabled />
          </Field>
        </div>
      </div>
    </FormSheet>
  )
}
