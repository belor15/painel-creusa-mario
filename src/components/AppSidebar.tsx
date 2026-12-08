import { Link, useMatchRoute } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import {
  CalendarDaysIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  FlaskConicalIcon,
  HomeIcon,
  ListTodoIcon,
  MessagesSquareIcon,
  PhoneIcon,
  PillIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import NavUser from './NavUser'
import { APP_HOME, APP_NAME } from '#/lib/app.ts'
import { AppLogo } from '#/components/AppLogo.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '#/components/ui/sidebar.tsx'

type NavItem = {
  to: LinkProps['to']
  label: string
  icon: LucideIcon
}

const NAV: Array<NavItem> = [
  { to: APP_HOME, label: 'Início', icon: HomeIcon },
  { to: '/agenda', label: 'Agenda', icon: CalendarDaysIcon },
  { to: '/pendencias', label: 'Pendências', icon: ListTodoIcon },
  { to: '/exames', label: 'Exames', icon: FlaskConicalIcon },
  { to: '/remedios', label: 'Remédios', icon: PillIcon },
  { to: '/relatorios', label: 'Relatórios médicos', icon: FileTextIcon },
  {
    to: '/duvidas',
    label: 'Dúvidas para as consultas',
    icon: MessagesSquareIcon,
  },
  {
    to: '/checklists',
    label: 'Antes de sair de casa',
    icon: ClipboardCheckIcon,
  },
  { to: '/contatos', label: 'Contatos', icon: PhoneIcon },
]

export default function AppSidebar() {
  const matchRoute = useMatchRoute()
  const { setOpenMobile } = useSidebar()

  // On a phone the sidebar is a drawer over the page. A tap on a link closes
  // it, so the visitor sees the page the link opens.
  const closeMobileDrawer = () => setOpenMobile(false)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={
                <Link to={APP_HOME} search={true} aria-label={APP_NAME} />
              }
              onClick={closeMobileDrawer}
            >
              <AppLogo surface="sidebar" withName size="lg" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Telas</SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {NAV.map((item) => (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton
                  tooltip={item.label}
                  size="lg"
                  className="text-base data-active:bg-sidebar-accent data-active:font-semibold"
                  isActive={Boolean(
                    matchRoute({ to: item.to, fuzzy: item.to !== '/' }),
                  )}
                  render={<Link to={item.to} search={true} />}
                  onClick={closeMobileDrawer}
                >
                  <item.icon className="size-5" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
