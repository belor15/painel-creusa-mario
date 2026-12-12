import { createFileRoute } from "@tanstack/react-router";
import { ExternalLinkIcon, FileTextIcon } from "lucide-react";
import { listRelatorios } from "#/lib/painel.ts";
import { combina, corFaixa } from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import { Button } from "#/components/ui/button.tsx";
import { CORES, PessoaBadge, Titulo, Vazio } from "#/components/painel.tsx";
import { cn } from "#/lib/utils.ts";

export const Route = createFileRoute("/_app/relatorios/")({
  loader: () => listRelatorios(),
  component: Relatorios,
});

/** Tira a data repetida do fim e põe a descrição (depois do travessão) na linha de baixo. */
function TituloRelatorio({ texto }: { texto: string }) {
  const limpo = texto.replace(/\s*\(\d{1,2}\/\d{1,2}\/\d{2,4}\)\s*$/, "");
  const i = limpo.indexOf(" – ");
  return (
    <div>
      <h2 className="text-lg leading-snug font-bold">
        {i >= 0 ? limpo.slice(0, i) : limpo}
      </h2>
      {i >= 0 ? (
        <p className="text-base leading-snug">{limpo.slice(i + 3)}</p>
      ) : null}
    </div>
  );
}

function Relatorios() {
  const itens = Route.useLoaderData();
  const pessoa = usePessoa();
  const lista = itens.filter((x) => combina(x.deQuem, pessoa));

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
                "flex flex-col gap-2 rounded-2xl border border-l-4 bg-card p-4 shadow-xs md:p-5",
                corFaixa(r.deQuem),
              )}
            >
              <div className="min-w-0 space-y-1">
                <PessoaBadge deQuem={r.deQuem} />
                <TituloRelatorio texto={r.relatorio} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-muted-foreground">{r.dataTexto}</p>
                {r.link ? (
                  <Button
                    className="h-10 shrink-0 px-4 text-base"
                    render={
                      <a href={r.link} target="_blank" rel="noreferrer" />
                    }
                  >
                    <ExternalLinkIcon />
                    Abrir
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
