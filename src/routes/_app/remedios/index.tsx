import { createFileRoute } from '@tanstack/react-router'
import { ExternalLinkIcon, PillIcon } from 'lucide-react'
import { listRemedios } from '#/lib/painel.ts'
import { combina, corFaixa } from '#/lib/pessoa.ts'
import { usePessoa } from '#/lib/use-pessoa.ts'
import { Button } from '#/components/ui/button.tsx'
import {
  CORES,
  Etiqueta,
  PessoaBadge,
  TONS,
  Titulo,
  Vazio,
} from '#/components/painel.tsx'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/_app/remedios/')({
  loader: () => listRemedios(),
  component: Remedios,
})

function Remedios() {
  const itens = Route.useLoaderData()
  const pessoa = usePessoa()
  const lista = itens.filter((x) => combina(x.deQuem, pessoa))

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={PillIcon}
        titulo="Remédios"
        subtitulo="Onde retirar, receitas e validade"
        cor={CORES.remedios}
      />
      {lista.length === 0 ? (
        <Vazio>Nenhum remédio cadastrado.</Vazio>
      ) : (
        <ul className="space-y-4">
          {lista.map((r) => (
            <li
              key={r.id}
              className={cn(
                'rounded-2xl border border-l-4 bg-card p-4 shadow-xs md:p-6',
                corFaixa(r.deQuem),
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <PessoaBadge deQuem={r.deQuem} />
                {r.destaque === 'Atenção' ? (
                  <Etiqueta className={TONS.aviso}>Pede atenção</Etiqueta>
                ) : (
                  <Etiqueta className={TONS.ok}>Tudo certo</Etiqueta>
                )}
              </div>
              <h2 className="mt-2 text-xl font-semibold">{r.remedio}</h2>
              {r.situacao ? <p className="mt-1 text-lg">{r.situacao}</p> : null}
              {r.detalhes.length ? (
                <dl className="mt-4 grid gap-3 border-t pt-4 md:grid-cols-2">
                  {r.detalhes.map((d) => (
                    <div key={d.rotulo}>
                      <dt className="text-sm font-medium text-muted-foreground">
                        {d.rotulo}
                      </dt>
                      <dd className="text-base">{d.valor}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {r.link ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="mt-4 h-11 px-4 text-base"
                  render={<a href={r.link} target="_blank" rel="noreferrer" />}
                >
                  <ExternalLinkIcon />
                  Abrir a pasta das receitas
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
