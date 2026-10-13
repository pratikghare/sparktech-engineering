import { useEffect, useState } from 'react'
import { useQuery, useMutation } from '@apollo/client/react'
import { format } from 'date-fns'
import { KeyRound, Sun, Moon, Monitor, Check } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, FormInput } from '@/components/formSheet'
import { UserAvatar } from '@/components/userMenu'
import { ChangePasswordForm } from '@/components/forms/changePasswordForm'
import { Spinner } from '@/components/spinner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/context/authContext'
import { useTheme, type Theme, accentColors } from '@/context/themeContext'
import { cn } from '@/lib/utils'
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

const BLANK = { firstName: '', lastName: '', phone: '' }

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right truncate">{value}</span>
    </div>
  )
}

const themeOptions: { value: Theme; label: string; description: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', description: 'Always use light theme', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Always use dark theme', icon: Moon },
  { value: 'system', label: 'System', description: 'Follow device preference', icon: Monitor },
]

const NOTIFICATION_PREFS_KEY = 'notification_prefs'

function loadNotificationPrefs() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREFS_KEY)
    return raw ? JSON.parse(raw) : { inApp: true, emailAlerts: false }
  } catch {
    return { inApp: true, emailAlerts: false }
  }
}

function PreferencesTab() {
  const { theme, setTheme, accent, setAccent } = useTheme()
  const [prefs, setPrefs] = useState(loadNotificationPrefs)

  useEffect(() => {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs))
  }, [prefs])

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Appearance</CardTitle>
          <CardDescription>Choose how Sparktech looks for you</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map(opt => {
              const Icon = opt.icon
              const isActive = theme === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-lg border p-4 text-center transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    isActive
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border text-muted-foreground',
                  )}
                >
                  <Icon className="size-5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{opt.label}</p>
                    <p className="text-xs text-muted-foreground">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <Separator className="my-4" />

          <div>
            <p className="text-sm font-medium text-foreground">Accent color</p>
            <p className="text-xs text-muted-foreground mb-3">Pick the highlight color used across the app</p>
            <div className="flex items-center gap-3">
              {accentColors.map(opt => {
                const isActive = accent === opt.value
                return (
                  <button
                    key={opt.value}
                    onClick={() => setAccent(opt.value)}
                    title={opt.label}
                    aria-label={opt.label}
                    className={cn(
                      'relative flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-all',
                      isActive ? 'ring-2 ring-foreground' : 'hover:scale-110',
                    )}
                    style={{ backgroundColor: opt.swatch }}
                  >
                    {isActive && <Check className="size-4 text-white drop-shadow" />}
                  </button>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Notifications</CardTitle>
          <CardDescription>Control how you receive alerts on this device</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">In-app notifications</p>
              <p className="text-xs text-muted-foreground">Show notifications inside the app</p>
            </div>
            <Switch checked={prefs.inApp} onCheckedChange={(v: boolean) => setPrefs((p: typeof prefs) => ({ ...p, inApp: v }))} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Email alerts</p>
              <p className="text-xs text-muted-foreground">Receive important alerts via email</p>
            </div>
            <Switch checked={prefs.emailAlerts} onCheckedChange={(v: boolean) => setPrefs((p: typeof prefs) => ({ ...p, emailAlerts: v }))} />
          </div>
        </CardContent>
      </Card>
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
    fields.phone !== (profile.phone ?? '')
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

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="flex flex-col gap-4 pt-4">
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
                <Field label="Designation" hint="Set by your organization — contact an admin to change it">
                  <FormInput value={profile.designation ?? ''} disabled placeholder="—" />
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
        </TabsContent>

        <TabsContent value="preferences" className="pt-4">
          <PreferencesTab />
        </TabsContent>
      </Tabs>

      <ChangePasswordForm
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        onSave={handleChangePassword}
      />
    </div>
  )
}
