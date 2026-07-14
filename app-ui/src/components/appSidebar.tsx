import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { useQuery } from '@apollo/client/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { PENDING_LEAVE_COUNT } from '@/graphql/documents'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { navigation, type NavSection } from '@/config/navigation'
import { COMPANY_NAME } from '@/config/app'
import logo from '@/assets/logo.png'

function NavBadge({ count }: { count: number }) {
  if (!count) return null
  return (
    <span className="ml-auto flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
      {count > 99 ? '99+' : count}
    </span>
  )
}

function SectionMenu({ section, badges }: { section: NavSection; badges: Record<string, number> }) {
  const { state, isMobile, setOpenMobile } = useSidebar()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(true)

  const closeMobile = () => { if (isMobile) setOpenMobile(false) }

  const isCollapsed = state === 'collapsed'
  const isSectionActive = section.items.some(i => i.path === pathname)

  if (isCollapsed) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              'flex size-8 items-center justify-center rounded-md transition-colors',
              'text-sidebar-foreground outline-none ring-sidebar-ring',
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              'focus-visible:ring-2',
              isSectionActive && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium',
            )}
          >
            <section.icon className="size-4 shrink-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                {section.title}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {section.items.map(item => (
                <DropdownMenuItem
                  key={item.path}
                  onClick={() => { navigate(item.path); closeMobile() }}
                  className={cn(
                    'gap-2 cursor-pointer',
                    pathname === item.path && 'font-medium',
                  )}
                >
                  <item.icon className="size-4 shrink-0 text-muted-foreground" />
                  {item.title}
                  <NavBadge count={badges[item.path] ?? 0} />
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        onClick={() => setOpen(prev => !prev)}
        tooltip={section.title}
        isActive={!open && isSectionActive}
      >
        <section.icon />
        <span>{section.title}</span>
        {open
          ? <ChevronDown className="ml-auto size-4 shrink-0" />
          : <ChevronRight className="ml-auto size-4 shrink-0" />
        }
      </SidebarMenuButton>

      {open && (
        <SidebarMenuSub>
          {section.items.map(item => (
            <SidebarMenuSubItem key={item.path}>
              <SidebarMenuSubButton
                render={<NavLink to={item.path} />}
                isActive={pathname === item.path}
                onClick={closeMobile}
              >
                <item.icon />
                <span>{item.title}</span>
                <NavBadge count={badges[item.path] ?? 0} />
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  )
}

export function AppSidebar() {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  const closeMobile = () => { if (isMobile) setOpenMobile(false) }

  const { data: pendingLeaveData } = useQuery<{ pendingLeaveCount: number }>(PENDING_LEAVE_COUNT, {
    pollInterval: 60_000,
  })
  const badges: Record<string, number> = {
    '/workforce/leave': pendingLeaveData?.pendingLeaveCount ?? 0,
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 flex-row items-center gap-2 border-b px-4 py-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <img src={logo} alt={COMPANY_NAME} className="size-6 shrink-0 rounded-md object-contain -ml-1 group-data-[collapsible=icon]:ml-0" />
        <span className="font-semibold text-base tracking-tight truncate group-data-[collapsible=icon]:hidden">
          {COMPANY_NAME}
        </span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<NavLink to={navigation.dashboard.path} />}
                isActive={pathname === navigation.dashboard.path}
                tooltip={navigation.dashboard.title}
                onClick={closeMobile}
              >
                <navigation.dashboard.icon />
                <span>{navigation.dashboard.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {navigation.sections.map((section: NavSection) => (
          <SidebarGroup key={section.key}>
            <SidebarMenu>
              <SectionMenu section={section} badges={badges} />
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t p-3">
        <span className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          v0.1.0
        </span>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
