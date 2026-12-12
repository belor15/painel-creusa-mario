import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { InfoIcon, ListTodoIcon } from "lucide-react";
import { Button } from "#/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog.tsx";
import { toast } from "sonner";
import {
  SITUACOES,
  ehLembrete,
  listAgenda,
  listPendencias,
  mudarSituacao,
} from "#/lib/painel.ts";
import type { SituacaoId } from "#/lib/painel.ts";
import { combina, corFaixa } from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import {
  CORES,
  PessoaBadge,
  TONS,
  Titulo,
  Vazio,
} from "#/components/painel.tsx";
import { cn } from "#/lib/utils.ts";
import { BolinhaData, corForte } from "#/components/compromisso.tsx";

const pendencias = (n: number) => (n === 1 ? "1 pendência" : `${n} pendências`);

export const Route = createFileRoute("/_app/pendencias/")({
  loader: async () => {
    const [itens, agenda] = await Promise.all([listPendencias(), listAgenda()]);
    return {
      itens,
      lembretes: agenda.itens.filter((a) => !a.passado && ehLembrete(a)),
    };
  },
  component: Pendencias,
});

type Item = Awaited<ReturnType<typeof listPendencias>>[number];

const ATIVO: Record<string, string> = {
  Falta:
    "bg-slate-700 text-white shadow-sm dark:bg-slate-200 dark:text-slate-900",
  "Aguardando resposta":
    "bg-amber-500 text-white shadow-sm dark:bg-amber-400 dark:text-amber-950",
  Resolvido:
    "bg-emerald-600 text-white shadow-sm dark:bg-emerald-400 dark:text-emerald-950",
};

function ItemPendencia({ item }: { item: Item }) {
  const router = useRouter();
  const [salvando, setSalvando] = useState<string | null>(null);

  async function mudar(id: SituacaoId, label: string) {
    if (item.situacaoId === id) return;
    setSalvando(id);
    try {
      await mudarSituacao({ data: { id: item.id, situacao: id } });
      toast.success(`Marcado como "${label}"`);
      await router.invalidate();
    } catch {
      toast.error("Não deu para salvar. Tente de novo.");
    } finally {
      setSalvando(null);
    }
  }

  return (
    <li
      className={cn(
        "rounded-2xl border border-l-4 bg-card p-4 shadow-xs",
        corFaixa(item.deQuem),
      )}
    >
      <PessoaBadge deQuem={item.deQuem} />
      <p
        className={cn(
          "mt-2 text-base leading-relaxed md:text-lg",
          item.situacao === "Resolvido" && "text-muted-foreground",
        )}
      >
        {item.tarefa}
      </p>
      <div
        role="group"
        aria-label="Situação"
        className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
      >
        {SITUACOES.map((s) => {
          const ativo = item.situacaoId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={ativo}
              disabled={salvando !== null}
              onClick={() => void mudar(s.id, s.label)}
              className={cn(
                "rounded-lg px-1 py-3 text-[0.8rem] font-medium whitespace-nowrap transition sm:px-2 sm:text-sm md:text-base",
                ativo
                  ? ATIVO[s.label]
                  : "text-muted-foreground hover:bg-background hover:text-foreground",
              )}
            >
              {salvando === s.id ? "Salvando…" : s.curto}
            </button>
          );
        })}
      </div>
      {item.mudadoPor ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Última mudança: {item.mudadoPor}, {item.mudadoEm}
        </p>
      ) : null}
    </li>
  );
}

type Bloco = { nome: string; itens: Array<Item> };
type Lista = { nome: string; blocos: Array<Bloco> };

function agrupar(itens: Array<Item>): Array<Lista> {
  const listas: Array<Lista> = [];
  for (const it of itens) {
    let lista = listas.find((l) => l.nome === it.lista);
    if (!lista) {
      lista = { nome: it.lista, blocos: [] };
      listas.push(lista);
    }
    let bloco = lista.blocos.find((b) => b.nome === it.bloco);
    if (!bloco) {
      bloco = { nome: it.bloco, itens: [] };
      lista.blocos.push(bloco);
    }
    bloco.itens.push(it);
  }
  return listas;
}

function ItensDoBloco({ itens }: { itens: Array<Item> }) {
  return (
    <ul className="space-y-3">
      {itens.map((it, i) => {
        const anterior = itens[i - 1];
        const novoSub =
          it.subtitulo !== "" && it.subtitulo !== anterior?.subtitulo;
        const novoGrupo =
          it.grupo !== "" && (it.grupo !== anterior?.grupo || novoSub);
        return (
          <div key={it.id} className="space-y-3">
            {novoSub ? (
              <p className="pt-2 text-base font-semibold text-primary">
                {it.subtitulo}
              </p>
            ) : null}
            {novoGrupo ? (
              <p className="text-sm font-medium text-muted-foreground">
                {it.grupo}
              </p>
            ) : null}
            <ItemPendencia item={it} />
          </div>
        );
      })}
    </ul>
  );
}

function semNumero(nome: string): string {
  return nome.replace(/^\s*\d+\s*[.)\-–]\s*/, "");
}

function pessoasDoBloco(itens: Array<Item>): string {
  const nomes: Array<string> = [];
  for (const it of itens) {
    for (const n of it.deQuem.split(/\s+e\s+/)) {
      if (n !== "" && !nomes.includes(n)) nomes.push(n);
    }
  }
  return nomes.join(" e ");
}

/** "Remédio: buscar na RioFarmes" -> 1ª parte em negrito, o resto embaixo. */
function TituloDoisPontos({
  texto,
  separador = ": ",
}: {
  texto: string;
  separador?: string;
}) {
  const i = texto.indexOf(separador);
  return (
    <div className="mt-1">
      <h3 className="text-lg leading-snug font-bold md:text-xl">
        {i >= 0 ? texto.slice(0, i) : texto}
      </h3>
      {i >= 0 ? (
        <p className="text-base leading-snug font-medium md:text-lg">
          {texto.slice(i + separador.length)}
        </p>
      ) : null}
    </div>
  );
}

function CardBloco({
  bloco,
  onDetalhes,
}: {
  bloco: Bloco;
  onDetalhes: () => void;
}) {
  const abertas = bloco.itens.filter((x) => x.situacao !== "Resolvido");
  const faltam = abertas.filter((x) => x.situacao === "Falta").length;
  const aguardando = abertas.filter(
    (x) => x.situacao === "Aguardando resposta",
  ).length;
  const primeira = abertas[0];
  const deQuem = pessoasDoBloco(bloco.itens);
  const resumo =
    abertas.length === 0
      ? "Tudo resolvido"
      : [
          faltam > 0 ? pendencias(faltam) : "",
          aguardando > 0 ? `${aguardando} aguardando` : "",
        ]
          .filter(Boolean)
          .join(" · ");
  return (
    <li
      className={cn(
        "relative rounded-3xl p-4 pr-20 shadow-xs",
        corForte(deQuem),
      )}
    >
      <PessoaBadge deQuem={deQuem} />
      <TituloDoisPontos texto={semNumero(bloco.nome)} />
      <p className="mt-1 text-base font-semibold opacity-90 md:text-lg">
        {resumo}
      </p>
      {primeira ? (
        <p className="mt-2 line-clamp-2 text-base leading-relaxed md:text-lg">
          {primeira.tarefa}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Ver detalhes"
        onClick={onDetalhes}
        className="absolute top-3 right-3 size-14 rounded-full border-0 bg-white text-slate-900 hover:bg-white/90"
      >
        <InfoIcon className="size-8" />
      </Button>
    </li>
  );
}

function Pendencias() {
  const [aberto, setAberto] = useState<{ lista: string; bloco: string } | null>(
    null,
  );
  const { itens, lembretes: todosLembretes } = Route.useLoaderData();
  const pessoa = usePessoa();
  const lembretes = todosLembretes.filter((a) => combina(a.deQuem, pessoa));
  const [verResolvidos, setVerResolvidos] = useState(false);
  const daPessoa = itens.filter((x) => combina(x.deQuem, pessoa));
  const faltam = daPessoa.filter((x) => x.situacao === "Falta").length;
  const aguardando = daPessoa.filter(
    (x) => x.situacao === "Aguardando resposta",
  ).length;
  const resolvidos = daPessoa.filter((x) => x.situacao === "Resolvido").length;
  const visiveis = verResolvidos
    ? daPessoa
    : daPessoa.filter((x) => x.situacao !== "Resolvido");
  const listas = agrupar(visiveis);
  const blocoAberto = aberto
    ? listas
        .find((l) => l.nome === aberto.lista)
        ?.blocos.find((b) => b.nome === aberto.bloco)
    : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={ListTodoIcon}
        titulo="Pendências"
        subtitulo="Toque na situação para mudar"
        cor={CORES.pendencias}
      />
      <div className="flex flex-wrap items-center gap-2">
        {faltam > 0 ? (
          <span
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium",
              TONS.neutro,
            )}
          >
            {pendencias(faltam)}
          </span>
        ) : null}
        {aguardando > 0 ? (
          <span
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium",
              TONS.aviso,
            )}
          >
            {aguardando} aguardando resposta
          </span>
        ) : null}
        {resolvidos > 0 ? (
          <button
            type="button"
            aria-pressed={verResolvidos}
            onClick={() => setVerResolvidos((v) => !v)}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium transition",
              verResolvidos ? TONS.okForte : TONS.ok,
            )}
          >
            {verResolvidos
              ? resolvidos === 1
                ? "Esconder o resolvido"
                : `Esconder os ${resolvidos} resolvidos`
              : resolvidos === 1
                ? "Ver 1 resolvido"
                : `Ver os ${resolvidos} resolvidos`}
          </button>
        ) : null}
      </div>
      {lembretes.length > 0 ? (
        <section className="space-y-3">
          <h2 className="border-b pb-2 text-2xl font-semibold">Lembretes</h2>
          <ul className="space-y-3">
            {lembretes.map((l) => (
              <li
                key={l.id}
                className={cn(
                  "flex items-start gap-3 rounded-3xl p-4 shadow-xs min-[400px]:gap-4",
                  corForte(l.deQuem),
                )}
              >
                <BolinhaData
                  dia={l.dia}
                  mes={l.mes}
                  quando={l.quando}
                  hora={l.diaInteiro ? "" : l.hora}
                />
                <div className="min-w-0 space-y-1">
                  <TituloDoisPontos texto={l.compromisso} separador=" – " />
                  {l.preparo ? <p className="text-base">{l.preparo}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {listas.length === 0 ? (
        <Vazio>Nada pendente aqui. Ótimo!</Vazio>
      ) : (
        listas.map((l) => (
          <section key={l.nome} className="space-y-5">
            <h2 className="border-b pb-2 text-2xl font-semibold">{l.nome}</h2>
            <ul className="space-y-3">
              {l.blocos
                .filter(
                  (b) =>
                    verResolvidos ||
                    b.itens.some((x) => x.situacao !== "Resolvido"),
                )
                .map((b) => (
                  <CardBloco
                    key={b.nome}
                    bloco={b}
                    onDetalhes={() =>
                      setAberto({ lista: l.nome, bloco: b.nome })
                    }
                  />
                ))}
            </ul>
          </section>
        ))
      )}
      <Dialog
        open={blocoAberto !== undefined}
        onOpenChange={(o) => {
          if (!o) setAberto(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-background sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl leading-snug md:text-2xl">
              {blocoAberto ? semNumero(blocoAberto.nome) : ""}
            </DialogTitle>
          </DialogHeader>
          {blocoAberto ? <ItensDoBloco itens={blocoAberto.itens} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
