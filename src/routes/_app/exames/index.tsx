import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeftIcon,
  CalendarCheckIcon,
  ChartLineIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileCheckIcon,
  FlaskConicalIcon,
  HourglassIcon,
} from "lucide-react";
import { listEvolucao, listExames } from "#/lib/painel.ts";
import { combina, corFaixa } from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import { Button } from "#/components/ui/button.tsx";
import { CORES, Etiqueta, PessoaBadge, Titulo } from "#/components/painel.tsx";
import { cn } from "#/lib/utils.ts";

export const Route = createFileRoute("/_app/exames/")({
  loader: async () => {
    const [exames, evolucao] = await Promise.all([listExames(), listEvolucao()]);
    return { exames, evolucao };
  },
  component: Exames,
});

type Item = Awaited<ReturnType<typeof listExames>>[number];

const COR_EVOLUCAO = "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-100";

const COR_SITUACAO: Record<string, string> = {
  Marcado: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100",
  "Aguardando resultado":
    "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  "Resultado disponível":
    "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
};

const GRUPOS = [
  {
    id: "agendados",
    nome: "Exames agendados",
    situacao: "Marcado",
    icon: CalendarCheckIcon,
    crescente: true,
  },
  {
    id: "resultado",
    nome: "Exames com resultado",
    situacao: "Resultado disponível",
    icon: FileCheckIcon,
    crescente: false,
  },
  {
    id: "aguardando",
    nome: "Aguardando resultado",
    situacao: "Aguardando resultado",
    icon: HourglassIcon,
    crescente: false,
  },
];

/** "Raio-X do tórax (Barra D'Or) – sem pneumonia": nome do exame em negrito, o achado embaixo. */
function TituloExame({ texto }: { texto: string }) {
  const i = texto.indexOf(" – ");
  const nome = i >= 0 ? texto.slice(0, i) : texto;
  const achado = i >= 0 ? texto.slice(i + 3) : "";
  const m = nome.match(/^(.*?)\s*(\([^)]*\))$/);
  return (
    <div className="mt-2">
      <h3 className="text-lg leading-snug font-bold">
        {m ? m[1] : nome}
        {m ? (
          <span className="font-medium text-muted-foreground"> {m[2]}</span>
        ) : null}
      </h3>
      {achado ? <p className="text-base leading-snug">{achado}</p> : null}
    </div>
  );
}

function CartaoExame({ item }: { item: Item }) {
  const pronto = item.situacao === "Resultado disponível";
  return (
    <li
      className={cn(
        "rounded-2xl border border-l-4 bg-card p-4 shadow-xs md:p-5",
        corFaixa(item.deQuem),
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <PessoaBadge deQuem={item.deQuem} />
        <Etiqueta className={COR_SITUACAO[item.situacao] ?? "bg-muted"}>
          {item.situacao}
        </Etiqueta>
      </div>
      <TituloExame texto={item.exame} />
      {item.dataTexto ? (
        <p className="text-muted-foreground">
          {item.situacao === "Marcado" ? "Marcado para" : "Feito em"}{" "}
          {item.dataTexto}
        </p>
      ) : null}
      {item.link ? (
        <Button
          variant={pronto ? "default" : "outline"}
          size="lg"
          className="mt-3 h-11 px-4 text-base"
          render={<a href={item.link} target="_blank" rel="noreferrer" />}
        >
          <ExternalLinkIcon />
          {pronto ? "Ver o resultado" : "Ver o pedido"}
        </Button>
      ) : null}
    </li>
  );
}

function Exames() {
  const { exames: itens, evolucao } = Route.useLoaderData();
  const pessoa = usePessoa();
  const [grupoId, setGrupoId] = useState<string | null>(null);
  const lista = itens.filter((x) => combina(x.deQuem, pessoa));
  const grupos = GRUPOS.map((g) => ({
    ...g,
    itens: lista
      .filter((x) => x.situacao === g.situacao)
      .sort((a, b) =>
        g.crescente
          ? a.dataISO.localeCompare(b.dataISO)
          : b.dataISO.localeCompare(a.dataISO),
      ),
  }));
  const comparaveis = evolucao.filter(
    (s) => combina(s.deQuem, pessoa) && s.medicoes.length > 1,
  ).length;
  const grupo = grupos.find((g) => g.id === grupoId && g.itens.length > 0);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <Titulo
        icon={FlaskConicalIcon}
        titulo="Exames"
        subtitulo="Os que faltam sair e os que já saíram"
        cor={CORES.exames}
      />
      {grupo ? (
        <div className="space-y-4">
          <Button
            variant="outline"
            size="lg"
            className="h-12 px-5 text-lg"
            onClick={() => setGrupoId(null)}
          >
            <ArrowLeftIcon />
            Voltar
          </Button>
          <h2 className="text-2xl font-semibold">{grupo.nome}</h2>
          <ul className="space-y-3">
            {grupo.itens.map((x) => (
              <CartaoExame key={x.id} item={x} />
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid gap-3">
          {grupos.map((g) => {
            const vazio = g.itens.length === 0;
            const Icone = g.icon;
            return (
              <button
                key={g.id}
                type="button"
                disabled={vazio}
                onClick={() => setGrupoId(g.id)}
                className={cn(
                  "flex items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-xs transition md:p-5",
                  vazio ? "opacity-70" : "hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-14 shrink-0 items-center justify-center rounded-full",
                    COR_SITUACAO[g.situacao],
                  )}
                >
                  <Icone className="size-7" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-xl leading-snug font-semibold">
                    {g.nome}
                  </span>
                  <span className="text-lg text-muted-foreground">
                    {vazio
                      ? "Nenhum por enquanto"
                      : g.itens.length === 1
                        ? "1 exame"
                        : `${g.itens.length} exames`}
                  </span>
                </span>
                {vazio ? null : (
                  <ChevronRightIcon className="size-6 shrink-0 text-muted-foreground" />
                )}
              </button>
            );
          })}
          <Link
            to="/exames/evolucao"
            search={(q) => ({ p: q.p })}
            className="flex items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-xs transition hover:bg-muted md:p-5"
          >
            <span
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-full",
                COR_EVOLUCAO,
              )}
            >
              <ChartLineIcon className="size-7" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-xl leading-snug font-semibold">
                Evolução dos exames
              </span>
              <span className="text-lg text-muted-foreground">
                {comparaveis === 0
                  ? "Gráficos de cada resultado"
                  : comparaveis === 1
                    ? "1 exame com gráfico"
                    : `${comparaveis} exames com gráfico`}
              </span>
            </span>
            <ChevronRightIcon className="size-6 shrink-0 text-muted-foreground" />
          </Link>
        </div>
      )}
    </div>
  );
}
