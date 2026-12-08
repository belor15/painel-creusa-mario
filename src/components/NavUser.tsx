import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '#/components/ui/sidebar.tsx'
import { useTheme } from '#/components/ThemeProvider.tsx'
import type { Theme } from '#/components/ThemeProvider.tsx'
import { useUsuario } from '#/lib/auth.ts'

const PROXIMO: Record<Theme, { tema: Theme; label: string; icon: typeof SunIcon }> = {
  system: { tema: 'light', label: 'Tela clara', icon: SunIcon },
  light: { tema: 'dark', label: 'Tela escura', icon: MoonIcon },
  dark: { tema: 'system', label: 'Tela automática', icon: MonitorIcon },
}

export default function NavUser() {
  const user = useUsuario()
  const { theme, setTheme } = useTheme()
  const prox = PROXIMO[theme]
  return (
    <SidebarMenu>
      {user ? (
        <SidebarMenuItem>
          <div className="flex items-center gap-2 px-2 py-1.5 text-sm group-data-[collapsible=icon]:hidden">
            <span className="flex size-8 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground">
              {user.fullName.charAt(0).toUpperCase()}
            </span>
            <span className="truncate font-medium">{user.fullName}</span>
          </div>
        </SidebarMenuItem>
      ) : null}
      <SidebarMenuItem>
        <SidebarMenuButton tooltip={prox.label} onClick={() => setTheme(prox.tema)}>
          <prox.icon className="size-5" />
          <span>{prox.label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
