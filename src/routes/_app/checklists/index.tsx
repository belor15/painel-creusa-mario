import { useState } from "react";
import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  RotateCcwIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  desmarcarTudo,
  diaSemanaCurto,
  listChecklists,
  marcarItem,
} from "#/lib/painel.ts";
import { combina } from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import { Button } from "#/components/ui/button.tsx";
import {
  CORES,
  PessoaBadge,
  TONS,
  Titulo,
  Vazio,
} from "#/components/painel.tsx";
import { cn } from "#/lib/utils.ts";
import { BolinhaData, corForte } from "#/components/compromisso.tsx";

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export const Route = createFileRoute("/_app/checklists/")({
  validateSearch: (s: Record<string, unknown>): { lista?: string } => ({
    lista: typeof s.lista === "string" && s.lista ? s.lista : undefined,
  }),
  loader: () => listChecklists(),
  component: Checklists,
});

type Item = Awaited<ReturnType<typeof listChecklists>>[number];
type Lista = {
  chave: string;
  nome: string;
  titulo: string;
  dataISO: string;
  deQuem: string;
  partes: Array<{ nome: string; itens: Array<Item> }>;
};

function agrupar(itens: Array<Item>): Array<Lista> {
  const listas: Array<Lista> = [];
  for (const it of itens) {
    const chave = `${it.checklist}|${it.deQuem}`;
    let l = listas.find((x) => x.chave === chave);
    if (!l) {
      l = {
        chave,
        nome: it.checklist,
        titulo: tituloDaLista(it.checklist, it.dataISO),
        dataISO: it.dataISO,
        deQuem: it.deQuem,
        partes: [],
      };
      listas.push(l);
    }
    let p = l.partes.find((x) => x.nome === it.parte);
    if (!p) {
      p = { nome: it.parte, itens: [] };
      l.partes.push(p);
    }
    p.itens.push(it);
  }
  // Básico primeiro; depois os compromissos por data.
  return listas.sort(
    (a, b) =>
      (a.dataISO === "" ? 0 : 1) - (b.dataISO === "" ? 0 : 1) ||
      a.dataISO.localeCompare(b.dataISO) ||
      a.deQuem.localeCompare(b.deQuem),
  );
}

/** "18/12 – Mário – Consulta no SARAH" vira "Consulta no SARAH". */
function tituloDaLista(nome: string, dataISO: string): string {
  if (dataISO === "") return "Checklist básico para qualquer saída";
  return nome
    .replace(/^\d{1,2}\/\d{1,2}\s*[–-]\s*/, "")
    .replace(/^(Creusa e Mário|Creusa|Mário)\s*[–-]\s*/, "");
}

function dataDaLista(dataISO: string): string {
  if (!dataISO) return "";
  const [, m, d] = dataISO.split("-");
  return `${diaSemanaCurto(`${dataISO}T12:00:00-03:00`)}, ${d}/${m}`;
}

function Checklists() {
  const itens = Route.useLoaderData();
  const pessoa = usePessoa();
  const router = useRouter();
  const [otimista, setOtimista] = useState<Record<string, boolean>>({});
  const feito = (it: Item) => otimista[it.id] ?? it.feito;
  // O básico é um cartão só (cinza); dentro dele se escolhe Creusa ou Mário.
  const basicos = agrupar(itens.filter((x) => x.dataISO === "" && !x.teste));
  const listas = agrupar(
    itens.filter((x) => x.dataISO !== "" && combina(x.deQuem, pessoa)),
  );
  const { lista: aberta } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const abrir = (chave?: string) =>
    void navigate({ search: (s) => ({ ...s, lista: chave }) });
  const [quem, setQuem] = useState<"Creusa" | "Mário">(
    pessoa === "mario" ? "Mário" : "Creusa",
  );
  const noBasico = aberta === "basico";
  const atual = noBasico
    ? basicos.find((l) => l.deQuem === quem)
    : listas.find((l) => l.chave === aberta);

  async function alternar(it: Item) {
    const novo = !feito(it);
    setOtimista((o) => ({ ...o, [it.id]: novo }));
    try {
      await marcarItem({ data: { id: it.id, feito: novo } });
      await router.invalidate();
    } catch {
      setOtimista((o) => ({ ...o, [it.id]: !novo }));
      toast.error("Não deu para salvar. Tente de novo.");
    }
  }

  async function recomecar(l: Lista) {
    const ids = l.partes
      .flatMap((p) => p.itens)
      .filter((it) => feito(it))
      .map((it) => it.id);
    if (ids.length === 0) return;
    setOtimista((o) => ({
      ...o,
      ...Object.fromEntries(ids.map((id) => [id, false])),
    }));
    try {
      await desmarcarTudo({ data: { ids } });
      toast.success("Lista desmarcada. Pronta para a próxima saída.");
      await router.invalidate();
    } catch {
      toast.error("Não deu para desmarcar. Tente de novo.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={ClipboardCheckIcon}
        titulo="Checklist"
        subtitulo={
          atual
            ? "Toque no item quando ele estiver separado"
            : "Escolha a lista que vai usar"
        }
        cor={CORES.checklists}
      />
      {listas.length === 0 && basicos.length === 0 ? (
        <Vazio>Nenhuma lista por enquanto.</Vazio>
      ) : !atual ? (
        <ul className="grid gap-4 xl:grid-cols-2">
          {basicos.length ? (
            <li>
              <button
                type="button"
                onClick={() => abrir("basico")}
                className="flex h-full w-full items-center gap-3 rounded-3xl bg-primary p-4 text-left text-primary-foreground shadow-xs transition hover:brightness-[0.97] md:p-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-lg leading-snug font-bold tracking-wide uppercase md:text-xl">
                    Checklist básico
                  </h2>
                  <p className="text-base font-medium opacity-90 md:text-lg">
                    Checklist para qualquer saída
                  </p>
                </div>
                <ChevronRightIcon className="size-5 shrink-0 opacity-80 md:size-6" />
              </button>
            </li>
          ) : null}
          {listas.map((l) => {
            const todos = l.partes.flatMap((p) => p.itens);
            const prontos = todos.filter((it) => feito(it)).length;
            return (
              <li key={l.chave}>
                <button
                  type="button"
                  onClick={() => abrir(l.chave)}
                  className={cn(
                    "flex h-full w-full items-center gap-2.5 rounded-3xl p-4 text-left shadow-xs transition hover:brightness-[0.97] min-[400px]:gap-4 md:p-5",
                    corForte(l.deQuem),
                  )}
                >
                  {l.dataISO ? (
                    <BolinhaData
                      dia={l.dataISO.slice(8, 10)}
                      mes={
                        MESES_CURTOS[Number(l.dataISO.slice(5, 7)) - 1] ?? ""
                      }
                      quando={`${l.dataISO}T12:00:00-03:00`}
                      hora=""
                    />
                  ) : null}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <PessoaBadge deQuem={l.deQuem} />
                    </div>
                    <h2 className="text-lg leading-snug font-bold md:text-xl xl:text-lg">
                      {l.titulo}
                    </h2>
                    <p className="font-medium opacity-90">
                      {prontos} de {todos.length} prontos
                    </p>
                  </div>
                  <ChevronRightIcon className="size-5 shrink-0 opacity-80 md:size-6" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        [atual].map((l) => {
          const todos = l.partes.flatMap((p) => p.itens);
          const prontos = todos.filter((it) => feito(it)).length;
          return (
            <div key={l.chave} className="space-y-4">
              <Button
                variant="outline"
                size="lg"
                className="h-11 px-4 text-base"
                onClick={() => abrir(undefined)}
              >
                <ArrowLeftIcon />
                Todas as listas
              </Button>
              {noBasico ? (
                <div
                  role="tablist"
                  className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5"
                >
                  {(["Creusa", "Mário"] as const)
                    .filter((n) => basicos.some((b) => b.deQuem === n))
                    .map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="tab"
                        aria-selected={quem === n}
                        onClick={() => setQuem(n)}
                        className={cn(
                          "h-12 rounded-xl text-lg font-medium transition-colors",
                          quem === n
                            ? n === "Creusa"
                              ? "bg-[oklch(0.5_0.15_305)] font-semibold text-white shadow-sm"
                              : "bg-[oklch(0.82_0.16_85)] font-semibold text-[oklch(0.25_0.05_70)] shadow-sm"
                            : "text-muted-foreground hover:bg-background/60",
                        )}
                      >
                        {n}
                      </button>
                    ))}
                </div>
              ) : null}
              <section className="overflow-hidden rounded-3xl border bg-card shadow-xs">
                <div className={cn("p-4 md:p-6", corForte(l.deQuem))}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <PessoaBadge deQuem={l.deQuem} />
                      {l.dataISO ? (
                        <p className="text-base font-semibold opacity-90">
                          {dataDaLista(l.dataISO)}
                        </p>
                      ) : null}
                      {l.dataISO ? (
                        <h2 className="text-xl leading-snug font-bold">
                          {l.titulo}
                        </h2>
                      ) : (
                        <>
                          <h2 className="text-xl leading-snug font-bold tracking-wide uppercase">
                            Checklist básico
                          </h2>
                          <p className="text-base font-medium">
                            Checklist para qualquer saída
                          </p>
                        </>
                      )}
                      <p className="font-medium opacity-90">
                        {prontos} de {todos.length} prontos
                      </p>
                    </div>
                    {prontos > 0 ? (
                      <Button
                        size="lg"
                        className="h-11 border-0 bg-white px-4 text-base text-slate-900 hover:bg-white/90"
                        onClick={() => void recomecar(l)}
                      >
                        <RotateCcwIcon />
                        Desmarcar tudo
                      </Button>
                    ) : null}
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/40">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        "bg-white",
                      )}
                      style={{
                        width: `${todos.length ? (prontos / todos.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-5 p-4 md:p-6">
                  {l.partes.map((p) => (
                    <div key={p.nome} className="space-y-2">
                      <h3 className="text-base font-semibold text-primary">
                        {p.nome}
                      </h3>
                      <ul className="space-y-2">
                        {p.itens.map((it) => {
                          const ok = feito(it);
                          return (
                            <li key={it.id}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={ok}
                                onClick={() => void alternar(it)}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-xl border p-3 text-left text-base transition md:text-lg",
                                  ok ? TONS.itemFeito : "hover:bg-muted",
                                )}
                              >
                                <span
                                  className={cn(
                                    "flex size-7 shrink-0 items-center justify-center rounded-lg border-2",
                                    ok
                                      ? TONS.caixaFeita
                                      : "border-input bg-background",
                                  )}
                                >
                                  {ok ? <CheckIcon className="size-5" /> : null}
                                </span>
                                <span className={cn(ok && TONS.riscoFeito)}>
                                  {it.item}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          );
        })
      )}
    </div>
  );
}
