import { createFileRoute, useRouter } from '@tanstack/react-router'
import { ExternalLinkIcon, MessagesSquareIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  listAgenda,
  listDuvidas,
  marcarDuvida,
  organizarDuvidas,
  type GrupoDuvidas,
} from '#/lib/painel.ts'
import { combina } from '#/lib/pessoa.ts'
import { usePessoa } from '#/lib/use-pessoa.ts'
import { Button } from '#/components/ui/button.tsx'
import {
  CORES,
  PessoaBadge,
  TONS,
  Titulo,
  Vazio,
} from '#/components/painel.tsx'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app/duvidas/')({
  loader: async () => {
    const [duvidas, agenda] = await Promise.all([listDuvidas(), listAgenda()])
    return organizarDuvidas(duvidas, agenda.itens)
  },
  component: Duvidas,
})

type Item = GrupoDuvidas['itens'][number]

function Resolvido({ item }: { item: Item }) {
  const router = useRouter()
  const [salvando, setSalvando] = useState<string | null>(null)

  async function marcar(resposta: 'Sim' | 'Não' | '') {
    setSalvando(resposta || 'desfazer')
    try {
      await marcarDuvida({ data: { id: item.id, resposta } })
      if (resposta === 'Sim') {
        toast.success('Dúvida resolvida. Ela saiu da lista.', {
          action: { label: 'Desfazer', onClick: () => void marcar('') },
        })
      } else if (resposta === 'Não') {
        toast.success('Combinado. Ela vai para a próxima consulta.')
      }
      await router.invalidate()
    } catch {
      toast.error('Não deu para salvar. Tente de novo.')
    } finally {
      setSalvando(null)
    }
  }

  const nao = item.resolvido === 'Não'
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="text-base font-semibold">Resolvido?</span>
      <Button
        size="lg"
        className="h-11 min-w-20 bg-emerald-600 px-4 text-base text-white hover:bg-emerald-700"
        disabled={salvando !== null}
        onClick={() => void marcar('Sim')}
      >
        Sim
      </Button>
      <Button
        size="lg"
        variant={nao ? 'default' : 'outline'}
        className={cn(
          'h-11 min-w-20 px-4 text-base',
          nao && 'bg-slate-700 text-white hover:bg-slate-800',
        )}
        disabled={salvando !== null}
        onClick={() => void marcar(nao ? '' : 'Não')}
      >
        Não
      </Button>
    </div>
  )
}

function Duvidas() {
  const grupos = Route.useLoaderData()
  const pessoa = usePessoa()
  const consultas = grupos
    .map((g) => ({ ...g, itens: g.itens.filter((x) => combina(x.deQuem, pessoa)) }))
    .filter((g) => g.itens.length > 0)

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={MessagesSquareIcon}
        titulo="Dúvidas para as consultas"
        subtitulo="O que perguntar ao médico"
        cor={CORES.duvidas}
      />
      {consultas.length === 0 ? (
        <Vazio>Nenhuma dúvida anotada.</Vazio>
      ) : (
        consultas.map((c) => (
          <section key={c.chave} className="space-y-4">
            <div className="space-y-2 rounded-2xl bg-accent p-4 text-accent-foreground md:p-5">
              <PessoaBadge deQuem={c.deQuem} />
              <h2 className="text-xl leading-snug font-semibold">{c.nome}</h2>
              {c.link ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 px-4 text-base"
                  render={<a href={c.link} target="_blank" rel="noreferrer" />}
                >
                  <ExternalLinkIcon />
                  Abrir o documento das dúvidas
                </Button>
              ) : null}
            </div>
            <ol className="space-y-3">
              {c.itens.map((d, i) => (
                <li
                  key={d.id}
                  className="flex gap-4 rounded-2xl border bg-card p-4 shadow-xs md:p-5"
                >
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-full text-base font-semibold',
                      TONS.numero,
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {d.veioDe ? (
                      <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium">
                        {d.veioDe}
                      </span>
                    ) : null}
                    <h3 className="text-lg leading-snug font-semibold">
                      {d.pergunta}
                    </h3>
                    {d.explicacao ? (
                      <p className="text-base leading-relaxed">
                        {d.explicacao}
                      </p>
                    ) : null}
                    {d.menores.length ? (
                      <ul className="list-disc space-y-1 pl-5 text-base leading-relaxed text-muted-foreground">
                        {d.menores.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    ) : null}
                    <Resolvido item={d} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
    </div>
  )
}
