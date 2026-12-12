import { Link, createFileRoute } from '@tanstack/react-router'
import {
  CalendarDaysIcon,
  ClipboardCheckIcon,
  HospitalIcon,
  FileTextIcon,
  FlaskConicalIcon,
  ListTodoIcon,
  MessagesSquareIcon,
  PhoneIcon,
  PillIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  listAgenda,
  listChecklists,
  listInternacoes,
  listContatos,
  listDuvidas,
  listExames,
  listPendencias,
  listRelatorios,
  listRemedios,
  diaSemanaCurto,
  ehLembrete,
  horaCurta,
} from '#/lib/painel.ts'
import { useUsuario } from '#/lib/auth.ts'
import { combina } from '#/lib/pessoa.ts'
import { usePessoa } from '#/lib/use-pessoa.ts'
import { CORES } from '#/components/painel.tsx'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app/')({
  loader: async () => {
    const [
      agenda,
      pendencias,
      exames,
      remedios,
      relatorios,
      duvidas,
      checklists,
      contatos,
      internacoes,
    ] = await Promise.all([
      listAgenda(),
      listPendencias(),
      listExames(),
      listRemedios(),
      listRelatorios(),
      listDuvidas(),
      listChecklists(),
      listContatos(),
      listInternacoes(),
    ])
    return {
      agenda,
      pendencias,
      exames,
      remedios,
      relatorios,
      duvidas,
      checklists,
      contatos,
      internacoes,
    }
  },
  component: Inicio,
})

type Cartao = {
  to:
    | '/agenda'
    | '/pendencias'
    | '/exames'
    | '/remedios'
    | '/relatorios'
    | '/duvidas'
    | '/checklists'
    | '/contatos'
  titulo: string
  resumo: string
  icon: LucideIcon
  cor: string
}

/** Próximo compromisso na cor forte da pessoa (igual aos botões Creusa/Mário). */
function corProximo(deQuem: string): string {
  if (deQuem === 'Creusa') return 'bg-[oklch(0.5_0.15_305)] text-white'
  if (deQuem === 'Mário') return 'bg-[oklch(0.82_0.16_85)] text-[oklch(0.3_0.06_70)]'
  return 'bg-primary text-primary-foreground'
}

/** "Fisio TDN (Dra. Simone)" -> ["Fisio TDN", "(Dra. Simone)"]: parênteses na linha de baixo. */
function partirTitulo(t: string): [string, string] {
  const i = t.indexOf(' (')
  return i > 0 ? [t.slice(0, i).trim(), t.slice(i).trim()] : [t, '']
}

function qtd(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`
}

function Inicio() {
  const d = Route.useLoaderData()
  const pessoa = usePessoa()
  const user = useUsuario()
  const nome = user?.fullName.split(' ')[0] ?? ''

  const internados = d.internacoes.filter((x) => combina(x.deQuem, pessoa))
  const proximos = d.agenda.itens.filter(
    (a) => !a.passado && !ehLembrete(a) && combina(a.deQuem, pessoa),
  )
  const proximo = proximos[0]
  const pend = d.pendencias.filter((x) => !x.teste && combina(x.deQuem, pessoa))
  const faltam = pend.filter((x) => x.situacao === 'Falta').length
  const aguardando = pend.filter(
    (x) => x.situacao === 'Aguardando resposta',
  ).length
  const semResultado = d.exames.filter(
    (x) => combina(x.deQuem, pessoa) && x.situacao !== 'Resultado disponível',
  ).length
  const rem = d.remedios.filter((x) => combina(x.deQuem, pessoa))
  const rel = d.relatorios.filter((x) => combina(x.deQuem, pessoa)).length
  const duv = d.duvidas.filter((x) => combina(x.deQuem, pessoa)).length
  const listas = new Set(
    d.checklists
      .filter((x) => !x.teste && combina(x.deQuem, pessoa))
      .map((x) => x.checklist),
  ).size

  const cartoes: Array<Cartao> = [
    {
      to: '/agenda',
      titulo: 'Agenda',
      resumo: proximos.length
        ? qtd(proximos.length, 'compromisso marcado', 'compromissos marcados')
        : 'Nada marcado',
      icon: CalendarDaysIcon,
      cor: CORES.agenda,
    },
    {
      to: '/pendencias',
      titulo: 'Pendências',
      resumo: `${qtd(faltam, 'item', 'itens')} para fazer${aguardando ? ` · ${aguardando} aguardando` : ''}`,
      icon: ListTodoIcon,
      cor: CORES.pendencias,
    },
    {
      to: '/exames',
      titulo: 'Exames',
      resumo: semResultado
        ? qtd(semResultado, 'aguardando resultado', 'aguardando resultado')
        : 'Todos com resultado',
      icon: FlaskConicalIcon,
      cor: CORES.exames,
    },
    {
      to: '/remedios',
      titulo: 'Remédios',
      resumo: qtd(rem.length, 'remédio', 'remédios'),
      icon: PillIcon,
      cor: CORES.remedios,
    },
    {
      to: '/relatorios',
      titulo: 'Relatórios médicos',
      resumo: qtd(rel, 'relatório', 'relatórios'),
      icon: FileTextIcon,
      cor: CORES.relatorios,
    },
    {
      to: '/duvidas',
      titulo: 'Dúvidas para as consultas',
      resumo: duv ? qtd(duv, 'pergunta', 'perguntas') : 'Nenhuma por enquanto',
      icon: MessagesSquareIcon,
      cor: CORES.duvidas,
    },
    {
      to: '/checklists',
      titulo: 'Checklist',
      resumo: qtd(listas, 'lista', 'listas'),
      icon: ClipboardCheckIcon,
      cor: CORES.checklists,
    },
    {
      to: '/contatos',
      titulo: 'Contatos',
      resumo: qtd(d.contatos.length, 'contato', 'contatos'),
      icon: PhoneIcon,
      cor: CORES.contatos,
    },
  ]

  const ORDEM: Array<string> = ['/agenda', '/checklists', '/remedios', '/exames', '/relatorios', '/duvidas', '/pendencias', '/contatos']
  cartoes.sort((a, b) => ORDEM.indexOf(a.to) - ORDEM.indexOf(b.to))

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          {nome ? `Olá, ${nome}!` : 'Olá!'}
        </h1>
        <p className="mt-1 text-lg text-muted-foreground">
          {d.agenda.hojeTexto}
        </p>
      </div>

      {internados.map((i) => (
        <div
          key={i.id}
          className="rounded-2xl border-2 border-red-300 bg-red-100 px-4 py-3 text-red-950 shadow-sm md:px-6 md:py-4 dark:border-red-800 dark:bg-red-950 dark:text-red-50"
        >
          <p className="flex items-center gap-1.5 text-sm font-semibold tracking-wide uppercase opacity-80">
            <HospitalIcon className="size-4" />
            Internação · {i.deQuem}
          </p>
          <p className="mt-1 text-xl leading-snug font-bold md:text-2xl">
            {i.hospital}
          </p>
          <p className="flex flex-wrap gap-x-4 text-lg leading-snug">
            {i.onde ? <span className="font-semibold">{i.onde}</span> : null}
            {i.visita ? (
              <span>
                <span className="font-semibold">Visita</span> {i.visita}
              </span>
            ) : null}
          </p>
        </div>
      ))}

      {proximo ? (
        <Link
          to="/agenda"
          search={true}
          className={cn(
            'block rounded-3xl p-5 shadow-sm transition hover:opacity-95 md:p-7',
            corProximo(proximo.deQuem),
          )}
        >
          <p className="text-sm font-semibold tracking-wide uppercase">
            <span className="opacity-85">Próximo compromisso</span>
            {proximo.deQuem ? (
              <>
                <span className="opacity-85">{' – '}</span>
                <span className="font-extrabold">{proximo.deQuem}</span>
              </>
            ) : null}
          </p>
          <div className="mt-3 flex items-center gap-4 md:gap-5">
            <div className="flex w-20 shrink-0 flex-col items-center rounded-2xl bg-white/25 px-1 py-2.5 md:w-24">
              <span className="text-4xl leading-none font-bold">
                {proximo.dia}
              </span>
              <span className="text-base font-semibold uppercase">
                {proximo.mes}
              </span>
              <span className="mt-1.5 w-full border-t border-current/30 pt-1.5 text-center text-lg leading-tight font-semibold">
                {diaSemanaCurto(proximo.quando)}
              </span>
              {proximo.hora ? (
                <span className="text-lg leading-tight font-semibold">
                  {horaCurta(proximo.hora)}
                </span>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="text-xl leading-snug font-semibold md:text-2xl">
                {partirTitulo(proximo.compromisso)[0]}
              </p>
              {partirTitulo(proximo.compromisso)[1] ? (
                <p className="text-lg leading-snug font-medium opacity-90 md:text-xl">
                  {partirTitulo(proximo.compromisso)[1]}
                </p>
              ) : null}
            </div>
          </div>
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {cartoes.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            search={true}
            className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs transition hover:border-primary/40 hover:shadow-md md:p-5"
          >
            <span
              className={cn(
                'flex size-12 items-center justify-center rounded-xl',
                c.cor,
              )}
            >
              <c.icon className="size-6" />
            </span>
            <span className="text-lg leading-tight font-semibold">
              {c.titulo}
            </span>
            <span className="text-sm text-muted-foreground">{c.resumo}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
