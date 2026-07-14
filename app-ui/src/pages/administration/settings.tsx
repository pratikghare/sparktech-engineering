import { useEffect, useState } from 'react'
import { useQuery, useMutation } from '@apollo/client/react'
import { format } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, FormInput } from '@/components/formSheet'
import { Spinner } from '@/components/spinner'
import { COMPANY_SETTINGS, UPDATE_COMPANY_SETTINGS } from '@/graphql/documents'

interface CompanySettings {
  companyName: string
  gstin: string | null
  address: string | null
  phone: string | null
  email: string | null
  updatedAt: string | null
}

const BLANK = { companyName: '', gstin: '', address: '', phone: '', email: '' }

export default function Settings() {
  const { data, loading } = useQuery<{ companySettings: CompanySettings }>(COMPANY_SETTINGS)
  const [updateCompanySettings, { loading: saving }] = useMutation(UPDATE_COMPANY_SETTINGS, {
    refetchQueries: [{ query: COMPANY_SETTINGS }],
  })

  const [fields, setFields] = useState(BLANK)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const settings = data?.companySettings

  useEffect(() => {
    if (settings) {
      setFields({
        companyName: settings.companyName,
        gstin: settings.gstin ?? '',
        address: settings.address ?? '',
        phone: settings.phone ?? '',
        email: settings.email ?? '',
      })
    }
  }, [settings])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFields(prev => ({ ...prev, [k]: e.target.value }))
    setSaved(false)
  }

  const isDirty = settings != null && (
    fields.companyName !== settings.companyName ||
    fields.gstin !== (settings.gstin ?? '') ||
    fields.address !== (settings.address ?? '') ||
    fields.phone !== (settings.phone ?? '') ||
    fields.email !== (settings.email ?? '')
  )

  async function handleSave() {
    if (!fields.companyName.trim()) return
    setSaveError(null)
    try {
      await updateCompanySettings({
        variables: {
          input: {
            companyName: fields.companyName.trim(),
            gstin: fields.gstin.trim() || null,
            address: fields.address.trim() || null,
            phone: fields.phone.trim() || null,
            email: fields.email.trim() || null,
          },
        },
      })
      setSaved(true)
    } catch (err: any) {
      setSaveError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to update settings')
    }
  }

  if (loading && !settings) {
    return <Spinner className="h-64" size={24} />
  }

  if (!settings) {
    return <p className="text-sm text-muted-foreground">Unable to load settings.</p>
  }

  return (
    <div className="flex flex-col gap-4 pb-6 pt-2 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Company Profile</CardTitle>
          <CardDescription>
            Shown on invoices and reports across the app
            {settings.updatedAt && ` · Last updated ${format(new Date(settings.updatedAt), 'dd MMM yyyy, h:mm a')}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Company Name" required>
            <FormInput value={fields.companyName} onChange={set('companyName')} placeholder="Company name" />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="GSTIN">
              <FormInput value={fields.gstin} onChange={set('gstin')} placeholder="27XXXXX..." className="font-mono uppercase" maxLength={15} />
            </Field>
            <Field label="Phone">
              <FormInput value={fields.phone} onChange={set('phone')} placeholder="Phone number" />
            </Field>
          </div>
          <Field label="Email">
            <FormInput type="email" value={fields.email} onChange={set('email')} placeholder="company@example.com" />
          </Field>
          <Field label="Address">
            <FormInput value={fields.address} onChange={set('address')} placeholder="Registered address" />
          </Field>

          <div className="flex items-center gap-3">
            <Button onClick={handleSave} disabled={!isDirty || saving || !fields.companyName.trim()}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            {saved && !isDirty && <span className="text-sm text-muted-foreground">Saved</span>}
            {saveError && <span className="text-sm text-destructive">{saveError}</span>}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
