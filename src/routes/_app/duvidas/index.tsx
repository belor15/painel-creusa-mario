import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ExternalLinkIcon, MessagesSquareIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  listDuvidas,
  marcarDuvida,
  organizarDuvidas,
  type GrupoDuvidas,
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
import {
  BolinhaData,
  corForte,
  TituloCompromisso,
} from "#/components/compromisso.tsx";

export const Route = createFileRoute("/_app/duvidas/")({
  loader: async () => organizarDuvidas(await listDuvidas()),
  component: Duvidas,
});

type Item = GrupoDuvidas["itens"][number];

function Resolvido({ item }: { item: Item }) {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const atual =
    item.resolvido === "Sim" || item.resolvido === "Não" ? item.resolvido : "";

  async function marcar(resposta: "Sim" | "Não") {
    // Tocar de novo no que já está marcado desfaz a marcação.
    const nova = atual === resposta ? "" : resposta;
    setSalvando(true);
    try {
      await marcarDuvida({ data: { id: item.id, resposta: nova } });
      await router.invalidate();
    } catch {
      toast.error("Não deu para salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  const corSim =
    atual === "Sim"
      ? "bg-emerald-700 text-white hover:bg-emerald-800"
      : atual === "Não"
        ? "bg-slate-200 text-slate-600 hover:bg-slate-300"
        : "bg-emerald-100 text-emerald-900 hover:bg-emerald-200";
  const corNao =
    atual === "Não"
      ? "bg-red-700 text-white hover:bg-red-800"
      : atual === "Sim"
        ? "bg-slate-200 text-slate-600 hover:bg-slate-300"
        : "bg-red-100 text-red-900 hover:bg-red-200";

  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="text-base font-semibold whitespace-nowrap">
        Resolvido?
      </span>
      <Button
        size="lg"
        aria-pressed={atual === "Sim"}
        className={cn("h-11 min-w-16 px-3 text-base font-semibold", corSim)}
        disabled={salvando}
        onClick={() => void marcar("Sim")}
      >
        Sim
      </Button>
      <Button
        size="lg"
        aria-pressed={atual === "Não"}
        className={cn("h-11 min-w-16 px-3 text-base font-semibold", corNao)}
        disabled={salvando}
        onClick={() => void marcar("Não")}
      >
        Não
      </Button>
    </div>
  );
}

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

/** "Consulta de 18/12/2026, 14:15 – Distúrbios do Movimento (SARAH-Rio)" vira cartão igual ao da Agenda. */
function CabecalhoConsulta({
  nome,
  deQuem,
  children,
}: {
  nome: string;
  deQuem: string;
  children: ReactNode;
}) {
  const m = nome.match(
    /(\d{2})\/(\d{2})\/(\d{4})(?:,?\s*(\d{1,2}:\d{2}))?\s*–\s*(.+)$/,
  );
  if (!m) {
    return (
      <div className="space-y-2 rounded-2xl bg-accent p-4 text-accent-foreground md:p-5">
        <PessoaBadge deQuem={deQuem} />
        <h2 className="text-xl leading-snug font-semibold">{nome}</h2>
        {children}
      </div>
    );
  }
  const [, dia = "", mes = "", ano = "", hora = "", resto = ""] = m;
  const p = resto.match(/^(.*?)\s*\(([^)]+)\)$/);
  // Só troca quando o parêntese é o lugar (começa com maiúscula): "Distúrbios do Movimento (SARAH-Rio)".
  const titulo =
    p?.[2] && /^[A-ZÀ-Ý]/.test(p[2])
      ? `${p[2]} – ${(p[1] ?? "").replace(/[()]/g, "")}`
      : resto.replace(/\(([a-zà-ý][^)]*)\)/g, "$1");
  return (
    <div className={cn("space-y-3 rounded-3xl p-4 md:p-6", corForte(deQuem))}>
      <div className="flex gap-3 min-[400px]:gap-4 md:gap-5">
        <BolinhaData
          dia={dia}
          mes={MESES_CURTOS[Number(mes) - 1] ?? ""}
          quando={`${ano}-${mes}-${dia}T12:00:00-03:00`}
          hora={hora}
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1">
            <PessoaBadge deQuem={deQuem} />
          </div>
          <TituloCompromisso titulo={titulo} />
        </div>
      </div>
      {children}
    </div>
  );
}

function Duvidas() {
  const grupos = Route.useLoaderData();
  const pessoa = usePessoa();
  const consultas = grupos
    .map((g) => ({
      ...g,
      itens: g.itens.filter((x) => combina(x.deQuem, pessoa)),
    }))
    .filter((g) => g.itens.length > 0);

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
            <CabecalhoConsulta nome={c.nome} deQuem={c.deQuem}>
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
            </CabecalhoConsulta>
            <ol className="space-y-3">
              {c.itens.map((d, i) => (
                <li
                  key={d.id}
                  className="flex gap-4 rounded-2xl border bg-card p-4 shadow-xs md:p-5"
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full text-base font-semibold",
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
  );
}
