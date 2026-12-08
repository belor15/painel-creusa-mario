import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { CheckIcon, ClipboardCheckIcon, RotateCcwIcon } from 'lucide-react'
import { toast } from 'sonner'
import { desmarcarTudo, listChecklists, marcarItem } from '#/lib/painel.ts'
import { combina, corFaixa } from '#/lib/pessoa.ts'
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

export const Route = createFileRoute('/_app/checklists/')({
  loader: () => listChecklists(),
  component: Checklists,
})

type Item = Awaited<ReturnType<typeof listChecklists>>[number]
type Lista = {
  nome: string
  deQuem: string
  partes: Array<{ nome: string; itens: Array<Item> }>
}

function agrupar(itens: Array<Item>): Array<Lista> {
  const listas: Array<Lista> = []
  for (const it of itens) {
    let l = listas.find((x) => x.nome === it.checklist)
    if (!l) {
      l = { nome: it.checklist, deQuem: it.deQuem, partes: [] }
      listas.push(l)
    }
    let p = l.partes.find((x) => x.nome === it.parte)
    if (!p) {
      p = { nome: it.parte, itens: [] }
      l.partes.push(p)
    }
    p.itens.push(it)
  }
  return listas
}

function Checklists() {
  const itens = Route.useLoaderData()
  const pessoa = usePessoa()
  const router = useRouter()
  const [otimista, setOtimista] = useState<Record<string, boolean>>({})
  const feito = (it: Item) => otimista[it.id] ?? it.feito
  const listas = agrupar(itens.filter((x) => combina(x.deQuem, pessoa)))

  async function alternar(it: Item) {
    const novo = !feito(it)
    setOtimista((o) => ({ ...o, [it.id]: novo }))
    try {
      await marcarItem({ data: { id: it.id, feito: novo } })
      await router.invalidate()
    } catch {
      setOtimista((o) => ({ ...o, [it.id]: !novo }))
      toast.error('Não deu para salvar. Tente de novo.')
    }
  }

  async function recomecar(l: Lista) {
    const ids = l.partes
      .flatMap((p) => p.itens)
      .filter((it) => feito(it))
      .map((it) => it.id)
    if (ids.length === 0) return
    setOtimista((o) => ({
      ...o,
      ...Object.fromEntries(ids.map((id) => [id, false])),
    }))
    try {
      await desmarcarTudo({ data: { ids } })
      toast.success('Lista desmarcada. Pronta para a próxima saída.')
      await router.invalidate()
    } catch {
      toast.error('Não deu para desmarcar. Tente de novo.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={ClipboardCheckIcon}
        titulo="Antes de sair de casa"
        subtitulo="Toque no item quando ele estiver separado"
        cor={CORES.checklists}
      />
      {listas.length === 0 ? (
        <Vazio>Nenhuma lista por enquanto.</Vazio>
      ) : (
        listas.map((l) => {
          const todos = l.partes.flatMap((p) => p.itens)
          const prontos = todos.filter((it) => feito(it)).length
          return (
            <section
              key={l.nome}
              className={cn(
                'rounded-2xl border border-l-4 bg-card p-4 shadow-xs md:p-6',
                corFaixa(l.deQuem),
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <PessoaBadge deQuem={l.deQuem} />
                  <h2 className="text-xl leading-snug font-semibold">
                    {l.nome}
                  </h2>
                  <p className="text-muted-foreground">
                    {prontos} de {todos.length} prontos
                  </p>
                </div>
                {prontos > 0 ? (
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11 px-4 text-base"
                    onClick={() => void recomecar(l)}
                  >
                    <RotateCcwIcon />
                    Desmarcar tudo
                  </Button>
                ) : null}
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    TONS.barra,
                  )}
                  style={{
                    width: `${todos.length ? (prontos / todos.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="mt-4 space-y-5">
                {l.partes.map((p) => (
                  <div key={p.nome} className="space-y-2">
                    <h3 className="text-base font-semibold text-primary">
                      {p.nome}
                    </h3>
                    <ul className="space-y-2">
                      {p.itens.map((it) => {
                        const ok = feito(it)
                        return (
                          <li key={it.id}>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={ok}
                              onClick={() => void alternar(it)}
                              className={cn(
                                'flex w-full items-center gap-3 rounded-xl border p-3 text-left text-base transition md:text-lg',
                                ok ? TONS.itemFeito : 'hover:bg-muted',
                              )}
                            >
                              <span
                                className={cn(
                                  'flex size-7 shrink-0 items-center justify-center rounded-lg border-2',
                                  ok
                                    ? TONS.caixaFeita
                                    : 'border-input bg-background',
                                )}
                              >
                                {ok ? <CheckIcon className="size-5" /> : null}
                              </span>
                              <span className={cn(ok && TONS.riscoFeito)}>
                                {it.item}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
