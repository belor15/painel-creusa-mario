import { useEffect } from 'react'
import { Link, createFileRoute, redirect, useMatchRoute, useNavigate } from '@tanstack/react-router'
import { HomeIcon } from 'lucide-react'
import { SemAcesso, chamar } from '#/lib/api.ts'
import { guardarUsuario, lerChave } from '#/lib/auth.ts'
import AppSidebar from '#/components/AppSidebar.tsx'
import PuxarParaAtualizar from '#/components/PuxarParaAtualizar.tsx'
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
      className="ml-auto flex shrink-0 rounded-full bg-muted p-1"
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
            'rounded-full px-1.5 py-1.5 text-[0.95rem] font-medium whitespace-nowrap transition-colors min-[440px]:px-3 min-[440px]:text-base md:px-5',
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

function BotaoInicio() {
  const { p } = Route.useSearch()
  const matchRoute = useMatchRoute()
  const naInicio = Boolean(matchRoute({ to: '/' }))
  return (
    <Link
      to="/"
      search={{ p }}
      aria-current={naInicio ? 'page' : undefined}
      className={cn(
        'flex h-11 shrink-0 items-center gap-1 rounded-full px-2 text-[0.95rem] min-[440px]:text-base whitespace-nowrap font-semibold transition-colors md:px-4',
        'bg-slate-600 text-white shadow-sm hover:bg-slate-700 dark:bg-slate-500',
      )}
    >
      <HomeIcon className="size-5" />
      Início
    </Link>
  )
}

function AppLayout() {
  const { p } = Route.useSearch()
  useEffect(() => {
    const el = document.documentElement
    if (p) el.dataset.pessoa = p
    else delete el.dataset.pessoa
  }, [p])
  return (
    <SidebarProvider>
      <NavigationProgress />
      <PuxarParaAtualizar />
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-1 border-b bg-background/95 px-2 backdrop-blur min-[440px]:px-3 md:px-4">
          <SidebarTrigger className="size-9 shrink-0 [&_svg]:size-5" />
          <BotaoInicio />
          <EscolhaPessoa />
        </header>
        <main className="@container/main flex flex-1 flex-col gap-4 p-4 pb-10 md:p-8">
          <PageOutlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
