import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon, PencilIcon, PlusIcon } from "lucide-react";
import {
  agoraHora,
  anotarDiario,
  hojeISO,
  listDiario,
  listInternacoes,
  podeEscreverDiario,
} from "#/lib/painel.ts";
import type { Anotacao } from "#/lib/painel.ts";
import { cn } from "#/lib/utils.ts";

export const Route = createFileRoute("/_app/internacao/diario/")({
  validateSearch: (s: Record<string, unknown>): { dia?: string } => ({
    dia:
      typeof s.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.dia)
        ? s.dia
        : undefined,
  }),
  loader: async () => {
    const [anotacoes, internados] = await Promise.all([
      listDiario(),
      listInternacoes(),
    ]);
    return { anotacoes, deQuem: internados[0]?.deQuem ?? "Mário" };
  },
  component: Diario,
});

const VERMELHO = "bg-[oklch(0.55_0.2_25)] text-white";
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const DIAS_LONGOS = [
  "Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado",
];

/** Datas "aaaa-mm-dd" tratadas ao meio-dia UTC, sem susto de fuso. */
function data(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}
function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function somar(isoDia: string, dias: number): string {
  const d = data(isoDia);
  d.setUTCDate(d.getUTCDate() + dias);
  return iso(d);
}
function inicioSemana(isoDia: string): string {
  return somar(isoDia, -data(isoDia).getUTCDay());
}

function corAutor(quem: string): string {
  if (quem === "Erick") return "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100";
  return "bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-100";
}

function Diario() {
  const { anotacoes, deQuem } = Route.useLoaderData();
  const { dia: diaBusca } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const hoje = hojeISO();
  const dia = diaBusca && diaBusca <= hoje ? diaBusca : hoje;
  const ir = (novo: string) => {
    if (novo > hoje) return;
    void navigate({ search: (s) => ({ ...s, dia: novo === hoje ? undefined : novo }), replace: true });
  };

  const comAnotacao = new Set(anotacoes.map((a) => a.dia));
  const doDia = anotacoes.filter((a) => a.dia === dia);
  const semana = Array.from({ length: 7 }, (_, i) => somar(inicioSemana(dia), i));
  const d = data(dia);
  const podeAvancar = dia < hoje;

  // Arrastar a tela para o lado troca de dia.
  const toque = useRef<{ x: number; y: number } | null>(null);

  const [aberto, setAberto] = useState<Anotacao | "nova" | null>(null);
  const escreve = podeEscreverDiario();

  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-4 pb-28 md:pb-6"
      onTouchStart={(e) => {
        const t = e.touches[0];
        toque.current = t ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0];
        const ini = toque.current;
        toque.current = null;
        if (!t || !ini || aberto) return;
        const dx = t.clientX - ini.x;
        const dy = t.clientY - ini.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        ir(somar(dia, dx < 0 ? 1 : -1));
      }}
    >
      <Link
        to="/internacao"
        search={true}
        className="inline-flex items-center gap-1 text-lg font-semibold"
      >
        <ChevronLeftIcon className="size-5" />
        Internação
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Diário da Internação
      </h1>

      <div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Semana anterior"
            onClick={() => ir(somar(dia, -7))}
            className="flex h-14 w-9 shrink-0 items-center justify-center text-[oklch(0.55_0.2_25)]"
          >
            <ChevronLeftIcon className="size-7" strokeWidth={3} />
          </button>
          {semana.map((s) => {
            const futuro = s > hoje;
            const marcado = s === dia;
            return (
              <button
                key={s}
                type="button"
                disabled={futuro}
                onClick={() => ir(s)}
                className={cn(
                  "flex flex-1 flex-col items-center rounded-2xl py-1.5 text-sm text-muted-foreground",
                  marcado && VERMELHO,
                  futuro && "opacity-30",
                )}
              >
                {SEMANA[data(s).getUTCDay()]}
                <span className={cn("text-xl leading-tight font-bold", marcado ? "text-white" : "text-foreground")}>
                  {data(s).getUTCDate()}
                </span>
                <span
                  className={cn(
                    "mt-0.5 size-1.5 rounded-full",
                    comAnotacao.has(s) ? (marcado ? "bg-white" : "bg-[oklch(0.55_0.2_25)]") : "invisible",
                  )}
                />
              </button>
            );
          })}
          <button
            type="button"
            aria-label="Próxima semana"
            disabled={!podeAvancar}
            onClick={() => ir(somar(dia, 7) > hoje ? hoje : somar(dia, 7))}
            className="flex h-14 w-9 shrink-0 items-center justify-center text-[oklch(0.55_0.2_25)] disabled:opacity-30"
          >
            <ChevronRightIcon className="size-7" strokeWidth={3} />
          </button>
        </div>
        <p className="mt-1 text-center text-sm font-medium text-muted-foreground">
          {MESES[data(semana[0]!).getUTCMonth()]}
          {data(semana[0]!).getUTCMonth() !== data(semana[6]!).getUTCMonth()
            ? ` e ${MESES[data(semana[6]!).getUTCMonth()]}`
            : ""}{" "}
          de {data(semana[6]!).getUTCFullYear()}
        </p>
      </div>

      <div className={cn("rounded-3xl px-4 py-3 shadow-sm md:px-6", VERMELHO)}>
        <h2 className="text-xl leading-snug font-bold">
          {DIAS_LONGOS[d.getUTCDay()]}, {d.getUTCDate()} de {MESES[d.getUTCMonth()]}
        </h2>
        {dia === hoje || dia === somar(hoje, -1) || doDia.length ? (
          <p className="font-medium opacity-90">
            {[
              dia === hoje ? "Hoje" : dia === somar(hoje, -1) ? "Ontem" : "",
              doDia.length ? `${doDia.length} ${doDia.length === 1 ? "registro" : "registros"}` : "",
            ].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </div>

      {doDia.length === 0 ? (
        <p className="rounded-3xl border border-dashed bg-card px-4 py-8 text-center text-lg font-medium text-muted-foreground">
          Sem anotação
        </p>
      ) : (
        <ul className="space-y-3">
          {doDia.map((a) => {
            const meu = escreve && a.quem === minhaAssinatura();
            return (
              <li key={a.id} className="rounded-3xl border bg-card p-4 shadow-xs">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-lg font-bold">{a.hora}</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-semibold", corAutor(a.quem))}>
                    {a.quem}
                  </span>
                  {meu ? (
                    <button
                      type="button"
                      onClick={() => setAberto(a)}
                      className="ml-auto flex items-center gap-1 rounded-full px-2 py-1 text-sm text-muted-foreground"
                    >
                      <PencilIcon className="size-4" /> Corrigir
                    </button>
                  ) : null}
                </div>
                <p className="text-lg leading-snug whitespace-pre-wrap">{a.texto}</p>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-center text-sm text-muted-foreground md:hidden">
        ← arraste para o lado para trocar de dia →
      </p>

      {escreve ? (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:p-0">
          <button
            type="button"
            onClick={() => setAberto("nova")}
            className={cn("flex w-full items-center justify-center gap-2 rounded-full py-4 text-lg font-bold shadow-lg", VERMELHO)}
          >
            <PlusIcon className="size-6" strokeWidth={3} />
            Escrever no diário
          </button>
        </div>
      ) : null}

      {aberto ? (
        <Escrever
          dia={dia}
          hoje={hoje}
          deQuem={deQuem}
          anotacao={aberto === "nova" ? null : aberto}
          fechar={() => setAberto(null)}
        />
      ) : null}
    </div>
  );
}

function minhaAssinatura(): string {
  const n = localStorage.getItem("painel-nome") ?? "";
  return n === "Fernanda" ? "Nanda" : n;
}

function Escrever({
  dia,
  hoje,
  deQuem,
  anotacao,
  fechar,
}: {
  dia: string;
  hoje: string;
  deQuem: string;
  anotacao: Anotacao | null;
  fechar: () => void;
}) {
  const router = useRouter();
  const [texto, setTexto] = useState(anotacao?.texto ?? "");
  const [hora, setHora] = useState(anotacao?.hora ?? (dia === hoje ? agoraHora() : ""));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);
  useEffect(() => campo.current?.focus(), []);
  const d = data(dia);
  const pronto = texto.trim() !== "" && /^\d{2}:\d{2}$/.test(hora) && !salvando;

  async function salvar() {
    if (!pronto) return;
    setSalvando(true);
    setErro("");
    try {
      await anotarDiario({ dia, hora, texto: texto.trim(), deQuem, linha: anotacao?.id });
      await router.invalidate();
      fechar();
    } catch {
      setErro("Não consegui salvar. Confira a internet e tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40 md:items-center md:justify-center" onClick={fechar}>
      <div
        className="w-full rounded-t-[1.75rem] bg-background p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl md:max-w-lg md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold">{anotacao ? "Corrigir registro" : "Novo registro"}</h2>
        <div className="mt-1 mb-3 flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>
            {dia === hoje ? "Hoje" : DIAS_LONGOS[d.getUTCDay()]}, {String(d.getUTCDate()).padStart(2, "0")}/{String(d.getUTCMonth() + 1).padStart(2, "0")} às
          </span>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            aria-label="Hora em que aconteceu"
            className="rounded-xl border-2 bg-card px-2 py-1 text-lg font-bold text-foreground"
          />
          <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-semibold", corAutor(minhaAssinatura()))}>
            {minhaAssinatura()}
          </span>
        </div>
        <textarea
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="O que aconteceu?"
          rows={6}
          className="w-full rounded-2xl border-2 bg-card p-3 text-lg leading-snug outline-none focus:border-[oklch(0.55_0.2_25)]"
        />
        {erro ? <p className="mt-2 font-medium text-red-700">{erro}</p> : null}
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={fechar} className="flex-1 rounded-full bg-muted py-3.5 text-lg font-bold">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void salvar()}
            disabled={!pronto}
            className={cn("flex-1 rounded-full py-3.5 text-lg font-bold disabled:opacity-50", VERMELHO)}
          >
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Seu nome entra sozinho. A hora é a de agora; troque se aconteceu antes.
        </p>
      </div>
    </div>
  );
}
