import { createFileRoute } from '@tanstack/react-router'
import { ExternalLinkIcon, FileTextIcon } from 'lucide-react'
import { listRelatorios } from '#/lib/painel.ts'
import { combina, corFaixa } from '#/lib/pessoa.ts'
import { usePessoa } from '#/lib/use-pessoa.ts'
import { Button } from '#/components/ui/button.tsx'
import { CORES, PessoaBadge, Titulo, Vazio } from '#/components/painel.tsx'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app/relatorios/')({
  loader: () => listRelatorios(),
  component: Relatorios,
})

function Relatorios() {
  const itens = Route.useLoaderData()
  const pessoa = usePessoa()
  const lista = itens.filter((x) => combina(x.deQuem, pessoa))

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={FileTextIcon}
        titulo="Relatórios médicos"
        subtitulo="Os mais novos primeiro"
        cor={CORES.relatorios}
      />
      {lista.length === 0 ? (
        <Vazio>Nenhum relatório salvo.</Vazio>
      ) : (
        <ul className="space-y-3">
          {lista.map((r) => (
            <li
              key={r.id}
              className={cn(
                'flex flex-col gap-3 rounded-2xl border border-l-4 bg-card p-4 shadow-xs md:flex-row md:items-center md:justify-between md:p-5',
                corFaixa(r.deQuem),
              )}
            >
              <div className="min-w-0 space-y-1">
                <PessoaBadge deQuem={r.deQuem} />
                <h2 className="text-lg leading-snug font-semibold">
                  {r.relatorio}
                </h2>
                {r.dataTexto ? (
                  <p className="text-muted-foreground">{r.dataTexto}</p>
                ) : null}
              </div>
              {r.link ? (
                <Button
                  size="lg"
                  className="h-11 shrink-0 px-4 text-base"
                  render={<a href={r.link} target="_blank" rel="noreferrer" />}
                >
                  <ExternalLinkIcon />
                  Abrir
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
