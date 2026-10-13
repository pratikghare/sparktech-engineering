import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useLocation, Navigate } from 'react-router'
import { ApolloProvider } from '@apollo/client/react'
import { Separator } from '@/components/ui/separator'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/appSidebar'
import { UserMenu } from '@/components/userMenu'
import { Spinner } from '@/components/spinner'
import { ThemeProvider } from '@/context/themeContext'
import { AuthProvider, useAuth } from '@/context/authContext'
import { apolloClient } from '@/lib/apolloClient'
import { navigation } from '@/config/navigation'
import { routeComponents } from '@/config/routes'

const Login = lazy(() => import('@/pages/auth/login'))
const NotFound = lazy(() => import('@/pages/notFound'))

const profileTitles: Record<string, { section: string; page: string }> = {
  '/profile': { section: 'Account', page: 'My Profile' },
}

function getPageTitle(path: string): { section: string; page: string } {
  if (profileTitles[path]) return profileTitles[path]
  if (path === navigation.dashboard.path) return { section: '', page: navigation.dashboard.title }
  for (const section of navigation.sections) {
    const item = section.items.find(i => i.path === path)
    if (item) return { section: section.title, page: item.title }
  }
  return { section: '', page: 'Not Found' }
}

function AppLayout() {
  const { pathname } = useLocation()
  const { section, page } = getPageTitle(pathname)

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4 hidden sm:block" />
          <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {section && (
              <>
                <span>{section}</span>
                <span>/</span>
              </>
            )}
            <span className="font-medium text-foreground">{page}</span>
          </nav>
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>

        <div className="flex flex-1 flex-col min-h-0 min-w-0 overflow-hidden">
          <div className="flex flex-1 flex-col min-h-0 min-w-0 overflow-y-auto px-4 py-2 gap-3">
            <div className="flex flex-1 flex-col min-h-0 min-w-0">
              <Suspense fallback={<Spinner className="h-full" size={28} />}>
                <Routes>
                  {Object.entries(routeComponents).map(([path, Component]) => (
                    <Route key={path} path={path} element={<Component />} />
                  ))}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Suspense fallback={<Spinner className="h-svh" size={28} />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ApolloProvider>
  )
}
