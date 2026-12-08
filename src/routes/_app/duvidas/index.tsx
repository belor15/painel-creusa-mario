import { createFileRoute } from '@tanstack/react-router'
import { ExternalLinkIcon, MessagesSquareIcon } from 'lucide-react'
import { listDuvidas } from '#/lib/painel.ts'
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
  loader: () => listDuvidas(),
  component: Duvidas,
})

type Item = Awaited<ReturnType<typeof listDuvidas>>[number]

function Duvidas() {
  const itens = Route.useLoaderData()
  const pessoa = usePessoa()
  const lista = itens.filter((x) => combina(x.deQuem, pessoa))
  const consultas: Array<{
    nome: string
    link: string
    deQuem: string
    itens: Array<Item>
  }> = []
  for (const it of lista) {
    let c = consultas.find((x) => x.nome === it.consulta)
    if (!c) {
      c = { nome: it.consulta, link: it.link, deQuem: it.deQuem, itens: [] }
      consultas.push(c)
    }
    c.itens.push(it)
  }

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
          <section key={c.nome} className="space-y-4">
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
                  <div className="min-w-0 space-y-2">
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
