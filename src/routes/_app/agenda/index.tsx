import { createFileRoute } from "@tanstack/react-router";
import {
  BriefcaseIcon,
  CalendarDaysIcon,
  CarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  MapPinIcon,
  PhoneIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button.tsx";
import { ehLembrete, listAgenda } from "#/lib/painel.ts";
import {
  COR_CARTAO_LEMBRETE,
  COR_FUNDO_LEMBRETE,
  combina,
  corFundoDia,
  tipoDia,
} from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import {
  CORES,
  Linha,
  PessoaBadge,
  Titulo,
  Vazio,
} from "#/components/painel.tsx";
import { cn } from "#/lib/utils.ts";
import {
  BolinhaData,
  TipoBadge,
  TituloCompromisso,
  corForte,
} from "#/components/compromisso.tsx";

export const Route = createFileRoute("/_app/agenda/")({
  loader: () => listAgenda(),
  component: Agenda,
});

type Item = Awaited<ReturnType<typeof listAgenda>>["itens"][number];

function CartaoAgenda({ item, marcado }: { item: Item; marcado?: boolean }) {
  return (
    <article
      id={`dia-${item.quando.slice(0, 10)}`}
      className={cn(
        "scroll-mt-20 rounded-3xl p-4 shadow-sm md:p-6",
        ehLembrete(item) ? COR_CARTAO_LEMBRETE : corForte(item.deQuem),
        item.passado && "opacity-60",
        marcado && "ring-4 ring-slate-700 ring-offset-2",
      )}
    >
      <div className="flex gap-3 min-[400px]:gap-4 md:gap-5">
        <BolinhaData
          dia={item.dia}
          mes={item.mes}
          quando={item.quando}
          hora={item.hora}
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1 md:gap-2 [&>span:first-child]:px-2 [&>span:first-child]:text-[0.8rem] md:[&>span:first-child]:px-3 md:[&>span:first-child]:text-sm">
            <PessoaBadge deQuem={item.deQuem} />
            <TipoBadge tipo={item.tipo} compromisso={item.compromisso} />
          </div>
          <TituloCompromisso titulo={item.compromisso} />
        </div>
      </div>
      <dl className="mt-3 space-y-1.5 empty:hidden [&_svg]:text-current [&_svg]:opacity-80">
        {item.sair ? (
          <Linha icon={CarIcon} rotulo="Sair de casa">
            {item.sair}
          </Linha>
        ) : null}
        {item.local ? (
          <Linha icon={MapPinIcon} rotulo="Onde">
            {item.local}
          </Linha>
        ) : null}
        {item.preparo ? (
          <Linha icon={InfoIcon} rotulo="Preparo">
            {item.preparo}
          </Linha>
        ) : null}
        {item.levar ? (
          <Linha icon={BriefcaseIcon} rotulo="Levar">
            {item.levar}
          </Linha>
        ) : null}
        {item.telefone ? (
          <Linha icon={PhoneIcon} rotulo="Telefone">
            <Telefone texto={item.telefone} />
          </Linha>
        ) : null}
      </dl>
    </article>
  );
}

function Telefone({ texto }: { texto: string }) {
  const m = texto.match(/^(.*?):\s*(\+?[\d\s().-]{8,})$/);
  if (!m) return <>{texto}</>;
  return (
    <>
      {m[1]}
      <span className="block whitespace-nowrap">{m[2]}</span>
    </>
  );
}

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function dois(n: number): string {
  return String(n).padStart(2, "0");
}

function hojeISO(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return partes;
}

function Agenda() {
  const { itens } = Route.useLoaderData();
  const pessoa = usePessoa();
  const lista = itens.filter(
    (a) => !ehLembrete(a) && combina(a.deQuem, pessoa),
  );
  const hoje = hojeISO();

  const [inicial] = useState(() => {
    const proximo = lista.find((a) => !a.passado && a.quando);
    return proximo ? proximo.quando.slice(0, 10) : hoje;
  });
  const [selecionado, setSelecionado] = useState("");
  const [ano, setAno] = useState(() => Number(inicial.slice(0, 4)));
  const [mes, setMes] = useState(() => Number(inicial.slice(5, 7)) - 1);

  const porDia = new Map<string, Item[]>();
  for (const a of lista) {
    if (!a.quando) continue;
    const k = a.quando.slice(0, 10);
    porDia.set(k, [...(porDia.get(k) ?? []), a]);
  }

  function mudarMes(delta: number) {
    const d = new Date(Date.UTC(ano, mes + delta, 1));
    setAno(d.getUTCFullYear());
    setMes(d.getUTCMonth());
  }

  const primeiroDiaSemana = new Date(Date.UTC(ano, mes, 1)).getUTCDay();
  const diasNoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const celulas: Array<number | null> = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => i + 1),
  ];

  const prefixo = `${ano}-${dois(mes + 1)}`;
  const doMes = lista
    .filter((a) => !a.passado && a.quando.startsWith(prefixo))
    .sort((x, y) => x.quando.localeCompare(y.quando));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 lg:max-w-6xl">
      <Titulo
        icon={CalendarDaysIcon}
        titulo="Agenda"
        subtitulo="Consultas e exames, por data"
        cor={CORES.agenda}
      />

      <div className="space-y-6 xl:grid xl:grid-cols-[21rem_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0">
        <section className="space-y-3 rounded-2xl border bg-card p-3 md:p-5 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              className="size-12 shrink-0 min-[400px]:size-14 xl:size-11"
              aria-label="Mês anterior"
              onClick={() => mudarMes(-1)}
            >
              <ChevronLeftIcon className="size-8" />
            </Button>
            <h2 className="text-center text-lg font-semibold whitespace-nowrap min-[400px]:text-xl md:text-2xl xl:text-xl">
              {MESES[mes]} de {ano}
            </h2>
            <Button
              variant="outline"
              className="size-12 shrink-0 min-[400px]:size-14 xl:size-11"
              aria-label="Próximo mês"
              onClick={() => mudarMes(1)}
            >
              <ChevronRightIcon className="size-8" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 md:gap-2 xl:gap-1">
            {SEMANA.map((s) => (
              <div
                key={s}
                className="py-1 text-center text-sm font-semibold text-muted-foreground md:text-base xl:text-sm"
              >
                {s}
              </div>
            ))}
            {celulas.map((n, i) => {
              if (n === null) return <div key={`v${i}`} />;
              const iso = `${ano}-${dois(mes + 1)}-${dois(n)}`;
              const doDiaItens = porDia.get(iso) ?? [];
              const reais = doDiaItens.filter((a) => !ehLembrete(a));
              const corDia =
                reais.length > 0
                  ? corFundoDia(tipoDia(reais.map((a) => a.deQuem)))
                  : doDiaItens.length > 0
                    ? COR_FUNDO_LEMBRETE
                    : null;
              return (
                <button
                  key={iso}
                  type="button"
                  aria-label={`Dia ${n}${doDiaItens.length > 0 ? `, ${doDiaItens.length} compromisso(s)` : ""}`}
                  aria-pressed={iso === selecionado}
                  onClick={() => {
                    setSelecionado(iso);
                    document
                      .getElementById(`dia-${iso}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl text-xl font-semibold md:text-2xl lg:aspect-auto lg:h-12 lg:text-lg",
                    corDia ?? "text-foreground",
                    iso === hoje && "ring-2 ring-foreground",
                    iso === selecionado &&
                      "outline-4 outline-offset-1 outline-primary",
                  )}
                >
                  {n}
                </button>
              );
            })}
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-base">
            <li className="flex items-center gap-2">
              <span className={cn("size-5 rounded", corFundoDia("creusa"))} />
              Creusa
            </li>
            <li className="flex items-center gap-2">
              <span className={cn("size-5 rounded", corFundoDia("mario"))} />
              Mário
            </li>
            <li className="flex items-center gap-2">
              <span className={cn("size-5 rounded", corFundoDia("ambos"))} />
              Os dois
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">
            {MESES[mes]} de {ano}
          </h2>
          {doMes.length === 0 ? (
            <Vazio>Nada marcado daqui para frente neste mês.</Vazio>
          ) : (
            <ul className="space-y-3">
              {doMes.map((a) => (
                <li key={a.id}>
                  <CartaoAgenda
                    item={a}
                    marcado={a.quando.slice(0, 10) === selecionado}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
