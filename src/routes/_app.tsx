import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { SemAcesso, chamar } from '#/lib/api.ts'
import { guardarUsuario, lerChave } from '#/lib/auth.ts'
import AppSidebar from '#/components/AppSidebar.tsx'
import {
  NavigationProgress,
  PageOutlet,
} from '#/components/kit/navigation-progress.tsx'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '#/components/ui/sidebar.tsx'
import { PESSOAS, corBotaoPessoa, lerPessoa } from '#/lib/pessoa.ts'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    if (!lerChave()) throw redirect({ to: '/sem-acesso' })
    if (!localStorage.getItem('painel-nome')) {
      try {
        const eu = await chamar<{ nome: string }>('eu')
        guardarUsuario(eu.nome)
      } catch (e) {
        if (e instanceof SemAcesso) throw redirect({ to: '/sem-acesso' })
        throw e
      }
    }
  },
  validateSearch: (s: Record<string, unknown>): { p?: 'creusa' | 'mario' } => ({
    p: s.p === 'creusa' || s.p === 'mario' ? s.p : undefined,
  }),
  component: AppLayout,
})

function EscolhaPessoa() {
  const { p } = Route.useSearch()
  const atual = lerPessoa(p)
  const navigate = useNavigate()
  return (
    <div
      role="group"
      aria-label="Ver de quem"
      className="ml-auto flex rounded-full bg-muted p-1"
    >
      {PESSOAS.map((x) => (
        <button
          key={x.value}
          type="button"
          aria-pressed={atual === x.value}
          onClick={() =>
            void navigate({
              to: '.',
              search: { p: x.value === 'todos' ? undefined : x.value },
            })
          }
          className={cn(
            'rounded-full px-3.5 py-1.5 text-base font-medium transition-colors md:px-5',
            atual === x.value
              ? corBotaoPessoa(x.value)
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {x.label}
        </button>
      ))}
    </div>
  )
}

function AppLayout() {
  return (
    <SidebarProvider>
      <NavigationProgress />
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur md:px-4">
          <SidebarTrigger className="size-10 [&_svg]:size-5" />
          <EscolhaPessoa />
        </header>
        <main className="@container/main flex flex-1 flex-col gap-4 p-4 pb-10 md:p-8">
          <PageOutlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
