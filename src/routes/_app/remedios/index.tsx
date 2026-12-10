import { createFileRoute } from '@tanstack/react-router'
import { ClockIcon, PillIcon } from 'lucide-react'
import { useState } from 'react'
import { listRemedios } from '#/lib/painel.ts'
import {
  combina,
  corBotaoPessoa,
  corCartaoPessoa,
  tipoDeQuem,
} from '#/lib/pessoa.ts'
import { usePessoa } from '#/lib/use-pessoa.ts'
import { CORES, Titulo, Vazio } from '#/components/painel.tsx'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app/remedios/')({
  loader: () => listRemedios(),
  component: Remedios,
})

type Remedio = Awaited<ReturnType<typeof listRemedios>>[number]
type Modo = 'remedio' | 'horario'

const CHAVE_MODO = 'painel-remedios-modo'

function lerModo(): Modo {
  try {
    return localStorage.getItem(CHAVE_MODO) === 'horario' ? 'horario' : 'remedio'
  } catch {
    return 'remedio'
  }
}

/** Cor só na visão "Todos" (lilás Creusa, amarelo Mário); vendo uma pessoa só, cartão branco. */
function corCartao(deQuem: string, pessoa: string) {
  if (pessoa !== 'todos')
    return 'bg-white border-black/10 dark:bg-card dark:border-border'
  const t = tipoDeQuem(deQuem)
  if (t === 'creusa')
    return 'bg-[oklch(0.91_0.06_305)] border-[oklch(0.76_0.1_305)] dark:bg-purple-950 dark:border-purple-800'
  if (t === 'mario')
    return 'bg-[oklch(0.92_0.1_92)] border-[oklch(0.78_0.13_88)] dark:bg-amber-950 dark:border-amber-800'
  return corCartaoPessoa(t)
}

const nomeComDose = (r: Remedio) => (r.dose ? `${r.remedio} ${r.dose}` : r.remedio)

function Remedios() {
  const itens = Route.useLoaderData()
  const pessoa = usePessoa()
  const [modo, setModo] = useState<Modo>(lerModo)
  const lista = itens.filter((x) => combina(x.deQuem, pessoa))

  function trocar(m: Modo) {
    setModo(m)
    try {
      localStorage.setItem(CHAVE_MODO, m)
    } catch {
      /* sem armazenamento: só não lembra a escolha */
    }
  }

  // Na visão "Todos", cada pessoa ganha sua parte; nas outras, só a pessoa escolhida.
  const donos = ['Creusa', 'Mário'].filter((d) => lista.some((r) => r.deQuem === d))
  const outros = lista.filter((r) => !donos.includes(r.deQuem))
  const grupos = [
    ...donos.map((d) => ({ dono: d, itens: lista.filter((r) => r.deQuem === d) })),
    ...(outros.length ? [{ dono: '', itens: outros }] : []),
  ]

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={PillIcon}
        titulo="Remédios"
        subtitulo="O que toma e em que horário"
        cor={CORES.remedios}
      />

      <div
        role="tablist"
        className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5"
      >
        {(
          [
            ['remedio', 'Por remédio', PillIcon],
            ['horario', 'Por horário', ClockIcon],
          ] as const
        ).map(([m, rotulo, Icone]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            onClick={() => trocar(m)}
            className={cn(
              'flex h-12 items-center justify-center gap-2 rounded-xl text-lg font-medium transition-colors',
              modo === m
                ? corBotaoPessoa(pessoa)
                : 'text-muted-foreground hover:bg-background/60',
            )}
          >
            <Icone className="size-5" />
            {rotulo}
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <Vazio>Nenhum remédio cadastrado.</Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.dono || 'outros'} className="space-y-4">
            {pessoa === 'todos' && g.dono ? (
              <h2 className="text-2xl font-semibold">{g.dono}</h2>
            ) : null}
            {modo === 'remedio' ? (
              <PorRemedio itens={g.itens} />
            ) : (
              <PorHorario itens={g.itens} />
            )}
          </section>
        ))
      )}
    </div>
  )
}

function PorRemedio({ itens }: { itens: Remedio[] }) {
  const pessoa = usePessoa()
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {itens.map((r) => {
        const qtds = new Set(r.horarios.map((h) => h.quantidade))
        const mesmaQtd = qtds.size <= 1
        return (
          <li
            key={r.id}
            className={cn(
              'rounded-2xl border p-4 shadow-xs md:p-5',
              corCartao(r.deQuem, pessoa),
            )}
          >
            <h3 className="text-xl font-semibold leading-snug">{r.remedio}</h3>
            {r.dose ? <p className="text-lg">{r.dose}</p> : null}
            {mesmaQtd && r.horarios[0]?.quantidade ? (
              <p className="mt-3 text-lg font-medium">{r.horarios[0].quantidade}</p>
            ) : null}
            {r.horarios.length ? (
              mesmaQtd ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.horarios.map((h) => (
                    <span
                      key={h.rotulo}
                      className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-3 py-1 text-base font-medium"
                    >
                      <ClockIcon className="size-4" />
                      {h.rotulo}
                    </span>
                  ))}
                </div>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {r.horarios.map((h) => (
                    <li key={h.rotulo} className="text-base">
                      <span className="font-semibold">{h.rotulo}:</span> {h.quantidade}
                    </li>
                  ))}
                </ul>
              )
            ) : null}
            {r.observacao ? (
              <p className="mt-3 text-base text-muted-foreground">{r.observacao}</p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function PorHorario({ itens }: { itens: Remedio[] }) {
  const pessoa = usePessoa()
  const mapa = new Map<
    string,
    { rotulo: string; ordem: number; doses: { r: Remedio; quantidade: string }[] }
  >()
  for (const r of itens) {
    for (const h of r.horarios) {
      // Mesmo horário escrito de jeitos diferentes ("20h" e "20h (depois do jantar)") vira um cartão só.
      const chave = String(h.ordem)
      const atual = mapa.get(chave) ?? { rotulo: h.rotulo, ordem: h.ordem, doses: [] }
      if (h.rotulo.length > atual.rotulo.length) atual.rotulo = h.rotulo
      atual.doses.push({ r, quantidade: h.quantidade })
      mapa.set(chave, atual)
    }
  }
  const horarios = [...mapa.values()].sort((a, b) => a.ordem - b.ordem)
  if (horarios.length === 0) return <Vazio>Nenhum horário cadastrado.</Vazio>

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {horarios.map((h) => (
        <li
          key={h.rotulo}
          className={cn(
            'rounded-2xl border p-4 shadow-xs md:p-5',
            corCartao(h.doses[0]?.r.deQuem ?? '', pessoa),
          )}
        >
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <ClockIcon className="size-5 shrink-0" />
            {h.rotulo}
          </h3>
          <ul className="mt-3 divide-y divide-foreground/10">
            {h.doses.map(({ r, quantidade }) => (
              <li key={r.id} className="py-2">
                <p className="text-lg font-medium leading-snug">{nomeComDose(r)}</p>
                {quantidade ? <p className="text-base">{quantidade}</p> : null}
                {r.observacao ? (
                  <p className="text-sm text-muted-foreground">{r.observacao}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
