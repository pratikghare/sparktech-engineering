import { useEffect, useState } from 'react'
import { useQuery, useMutation } from '@apollo/client/react'
import { format } from 'date-fns'
import { KeyRound } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, FormInput } from '@/components/formSheet'
import { UserAvatar } from '@/components/userMenu'
import { ChangePasswordForm } from '@/components/forms/changePasswordForm'
import { Spinner } from '@/components/spinner'
import { useAuth } from '@/context/authContext'
import { MY_PROFILE, UPDATE_MY_PROFILE, CHANGE_PASSWORD } from '@/graphql/documents'

interface MyProfile {
  employeeId: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  designation: string | null
  siteName: string | null
  role: string
  lastLogin: string | null
}

const BLANK = { firstName: '', lastName: '', phone: '', designation: '' }

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right truncate">{value}</span>
    </div>
  )
}

export default function UserProfile() {
  const { data, loading } = useQuery<{ myProfile: MyProfile | null }>(MY_PROFILE)
  const [updateMyProfile, { loading: saving }] = useMutation(UPDATE_MY_PROFILE, {
    refetchQueries: [{ query: MY_PROFILE }],
  })
  const [changePassword] = useMutation(CHANGE_PASSWORD)
  const { updateUserName } = useAuth()

  const [fields, setFields] = useState(BLANK)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)

  const profile = data?.myProfile

  useEffect(() => {
    if (profile) {
      setFields({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone ?? '',
        designation: profile.designation ?? '',
      })
    }
  }, [profile])

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFields(prev => ({ ...prev, [k]: e.target.value }))
    setSaved(false)
  }

  const isDirty = profile != null && (
    fields.firstName !== profile.firstName ||
    fields.lastName !== profile.lastName ||
    fields.phone !== (profile.phone ?? '') ||
    fields.designation !== (profile.designation ?? '')
  )

  async function handleSave() {
    if (!fields.firstName.trim() || !fields.lastName.trim()) return
    setSaveError(null)
    try {
      await updateMyProfile({
        variables: {
          input: {
            firstName: fields.firstName.trim(),
            lastName: fields.lastName.trim(),
            phone: fields.phone.trim() || null,
            designation: fields.designation.trim() || null,
          },
        },
      })
      updateUserName(`${fields.firstName.trim()} ${fields.lastName.trim()}`)
      setSaved(true)
    } catch (err: any) {
      setSaveError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to update profile')
    }
  }

  async function handleChangePassword(currentPassword: string, newPassword: string) {
    await changePassword({ variables: { currentPassword, newPassword } })
  }

  if (loading && !profile) {
    return <Spinner className="h-64" size={24} />
  }

  if (!profile) {
    return <p className="text-sm text-muted-foreground">Unable to load profile.</p>
  }

  const fullName = `${profile.firstName} ${profile.lastName}`

  return (
    <div className="flex flex-col gap-4 pb-6 pt-2 max-w-2xl">
      <div className="flex items-center gap-4">
        <UserAvatar name={fullName} size="lg" />
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight truncate">{fullName}</h1>
          <p className="text-sm text-muted-foreground truncate">{profile.designation ?? profile.role}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Profile Information</CardTitle>
          <CardDescription>Update your name and contact details</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First Name" required>
              <FormInput value={fields.firstName} onChange={set('firstName')} placeholder="First name" />
            </Field>
            <Field label="Last Name" required>
              <FormInput value={fields.lastName} onChange={set('lastName')} placeholder="Last name" />
            </Field>
            <Field label="Phone">
              <FormInput value={fields.phone} onChange={set('phone')} placeholder="Phone number" />
            </Field>
            <Field label="Designation">
              <FormInput value={fields.designation} onChange={set('designation')} placeholder="e.g. Site Engineer" />
            </Field>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={handleSave}
              disabled={!isDirty || saving || !fields.firstName.trim() || !fields.lastName.trim()}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            {saved && !isDirty && <span className="text-sm text-muted-foreground">Saved</span>}
            {saveError && <span className="text-sm text-destructive">{saveError}</span>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Account Details</CardTitle>
          <CardDescription>Read-only information managed by your organization</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          <InfoRow label="Employee ID" value={profile.employeeId} />
          <InfoRow label="Login Email" value={profile.email} />
          <InfoRow label="Role" value={profile.role} />
          <InfoRow label="Site" value={profile.siteName ?? '—'} />
          <InfoRow
            label="Last Login"
            value={profile.lastLogin ? format(new Date(profile.lastLogin), 'dd MMM yyyy, h:mm a') : '—'}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Security</CardTitle>
          <CardDescription>Change your account password</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setPasswordOpen(true)}>
            <KeyRound />
            Change Password
          </Button>
        </CardContent>
      </Card>

      <ChangePasswordForm
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        onSave={handleChangePassword}
      />
    </div>
  )
}
