import { Outlet, createRootRoute } from '@tanstack/react-router'
import { NotFound } from '#/components/NotFound.tsx'
import { ThemeProvider } from '#/components/ThemeProvider.tsx'
import { Toaster } from '#/components/ui/sonner.tsx'
import { Erro } from '#/components/Erro.tsx'

export const Route = createRootRoute({
  errorComponent: Erro,
  notFoundComponent: NotFound,
  component: () => (
    <ThemeProvider>
      <Outlet />
      <Toaster />
    </ThemeProvider>
  ),
})
