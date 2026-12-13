import { useRef } from "react";
import type { ReactNode } from "react";
import {
  ActivityIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MessageCircleIcon,
  StethoscopeIcon,
  UtensilsCrossedIcon,
} from "lucide-react";
import { BOLINHA, comoInfo } from "#/lib/noticias.ts";
import type { Noticia } from "#/lib/noticias.ts";
import { cn } from "#/lib/utils.ts";

export const VERMELHO = "bg-[oklch(0.55_0.2_25)] text-white";
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export const DIAS_LONGOS = [
  "Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado",
];

/** Datas "aaaa-mm-dd" tratadas ao meio-dia UTC, sem susto de fuso. */
export function data(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}
export function somar(isoDia: string, dias: number): string {
  const d = data(isoDia);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Fileira da semana com setas, faixa vermelha do dia e lista, com arrastar para o lado. */
export function DiaANoite({
  dia,
  hoje,
  ir,
  comNoticia,
  quantas,
  children,
  bloquearArrasto = false,
}: {
  dia: string;
  hoje: string;
  ir: (novo: string) => void;
  comNoticia: Set<string>;
  quantas: number;
  children: ReactNode;
  bloquearArrasto?: boolean;
}) {
  const ini = somar(dia, -data(dia).getUTCDay());
  const semana = Array.from({ length: 7 }, (_, i) => somar(ini, i));
  const d = data(dia);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const primeiro = data(semana[0]!);
  const ultimo = data(semana[6]!);

  return (
    <div
      className="space-y-4"
      onTouchStart={(e) => {
        const t = e.touches[0];
        toque.current = t ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0];
        const i0 = toque.current;
        toque.current = null;
        if (!t || !i0 || bloquearArrasto) return;
        const dx = t.clientX - i0.x;
        const dy = t.clientY - i0.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        ir(somar(dia, dx < 0 ? 1 : -1));
      }}
    >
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
                    comNoticia.has(s) ? (marcado ? "bg-white" : "bg-[oklch(0.55_0.2_25)]") : "invisible",
                  )}
                />
              </button>
            );
          })}
          <button
            type="button"
            aria-label="Próxima semana"
            disabled={dia >= hoje}
            onClick={() => ir(somar(dia, 7) > hoje ? hoje : somar(dia, 7))}
            className="flex h-14 w-9 shrink-0 items-center justify-center text-[oklch(0.55_0.2_25)] disabled:opacity-30"
          >
            <ChevronRightIcon className="size-7" strokeWidth={3} />
          </button>
        </div>
        <p className="mt-1 text-center text-sm font-medium text-muted-foreground">
          {MESES[primeiro.getUTCMonth()]}
          {primeiro.getUTCMonth() !== ultimo.getUTCMonth() ? ` e ${MESES[ultimo.getUTCMonth()]}` : ""} de{" "}
          {ultimo.getUTCFullYear()}
        </p>
      </div>

      <div className={cn("rounded-3xl px-4 py-3 shadow-sm md:px-6", VERMELHO)}>
        <h2 className="text-xl leading-snug font-bold">
          {DIAS_LONGOS[d.getUTCDay()]}, {d.getUTCDate()} de {MESES[d.getUTCMonth()]}
        </h2>
        {dia === hoje || dia === somar(hoje, -1) || quantas ? (
          <p className="font-medium opacity-90">
            {[
              dia === hoje ? "Hoje" : dia === somar(hoje, -1) ? "Ontem" : "",
              quantas ? `${quantas} ${quantas === 1 ? "notícia" : "notícias"}` : "",
            ].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </div>

      {children}

      <p className="text-center text-sm text-muted-foreground md:hidden">
        ← arraste para o lado para trocar de dia →
      </p>
    </div>
  );
}

const ICONE = {
  Refeição: UtensilsCrossedIcon,
  Fisioterapia: ActivityIcon,
  "Avaliação médica": StethoscopeIcon,
  Recado: MessageCircleIcon,
} as const;

/** Um cartão do diário: hora, etiqueta do tipo e o texto (refeição = bolinha + frase). */
export function CartaoNoticia({
  n,
  nome,
  acao,
}: {
  n: Noticia;
  nome: string;
  acao?: ReactNode;
}) {
  const Icone = ICONE[n.tipo];
  const como = n.tipo === "Refeição" ? comoInfo(n.como) : null;
  const etiqueta = n.tipo === "Refeição" ? n.refeicao || "Refeição" : n.tipo;
  return (
    <li className="rounded-3xl border bg-card p-4 shadow-xs">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-lg font-bold">{n.hora}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-sm font-semibold text-red-900 dark:bg-red-950 dark:text-red-100">
          <Icone className="size-4" />
          {etiqueta}
        </span>
        {acao ? <span className="ml-auto">{acao}</span> : null}
      </div>
      {como ? (
        <p className="flex items-center gap-3 text-lg leading-snug font-medium">
          <span className={cn("size-6 shrink-0 rounded-full shadow-inner", BOLINHA[como.cor])} />
          {como.frase(nome)}
        </p>
      ) : null}
      {n.texto ? (
        <p className={cn("text-lg leading-snug whitespace-pre-wrap", como && "mt-1.5 text-muted-foreground")}>
          {n.texto}
        </p>
      ) : null}
    </li>
  );
}

export function ListaNoticias({
  lista,
  nome,
  acao,
}: {
  lista: Array<Noticia>;
  nome: string;
  acao?: (n: Noticia) => ReactNode;
}) {
  if (lista.length === 0)
    return (
      <p className="rounded-3xl border border-dashed bg-card px-4 py-8 text-center text-lg font-medium text-muted-foreground">
        Sem notícias neste dia
      </p>
    );
  return (
    <ul className="space-y-3">
      {lista.map((n) => (
        <CartaoNoticia key={n.id} n={n} nome={nome} acao={acao?.(n)} />
      ))}
    </ul>
  );
}
