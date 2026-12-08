import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '#/lib/utils.ts'
import { corPessoa } from '#/lib/pessoa.ts'

export const CORES = {
  agenda: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  pendencias:
    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  exames: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  remedios: 'bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-200',
  relatorios:
    'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
  duvidas:
    'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
  checklists:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  contatos: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
} as const

export const TONS = {
  neutro: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
  aviso: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100',
  ok: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100',
  okForte: 'bg-emerald-600 text-white',
  numero:
    'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-100',
  barra: 'bg-emerald-500',
  itemFeito:
    'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-50',
  caixaFeita: 'border-emerald-600 bg-emerald-600 text-white',
  riscoFeito: 'line-through decoration-emerald-600/60',
} as const

export function Titulo({
  icon: Icon,
  titulo,
  subtitulo,
  cor,
}: {
  icon: LucideIcon
  titulo: string
  subtitulo?: string
  cor: string
}) {
  return (
    <div className="flex items-center gap-4">
      <span
        className={cn(
          'flex size-14 shrink-0 items-center justify-center rounded-2xl',
          cor,
        )}
      >
        <Icon className="size-7" />
      </span>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          {titulo}
        </h1>
        {subtitulo ? (
          <p className="text-muted-foreground">{subtitulo}</p>
        ) : null}
      </div>
    </div>
  )
}

export function PessoaBadge({ deQuem }: { deQuem: string }) {
  if (!deQuem) return null
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-0.5 text-sm font-medium',
        corPessoa(deQuem),
      )}
    >
      {deQuem}
    </span>
  )
}

export function Etiqueta({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-0.5 text-sm font-medium',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed p-8 text-center text-lg text-muted-foreground">
      {children}
    </div>
  )
}

export function Secao({
  titulo,
  children,
}: {
  titulo: string
  children: ReactNode
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}

export function DataBloco({ dia, mes }: { dia: string; mes: string }) {
  return (
    <div className="flex w-16 shrink-0 flex-col items-center self-start rounded-2xl bg-accent py-2 text-accent-foreground">
      <span className="text-3xl leading-none font-bold">{dia}</span>
      <span className="text-sm font-medium uppercase">{mes}</span>
    </div>
  )
}

export function Linha({
  icon: Icon,
  rotulo,
  children,
}: {
  icon: LucideIcon
  rotulo: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-2.5">
      <Icon className="mt-1 size-4.5 shrink-0 text-primary" />
      <div>
        <dt className="inline font-medium">{rotulo}: </dt>
        <dd className="inline">{children}</dd>
      </div>
    </div>
  )
}
