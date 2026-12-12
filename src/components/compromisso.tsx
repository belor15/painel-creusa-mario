import {
  FlaskConicalIcon,
  MapPinIcon,
  PersonStandingIcon,
  StethoscopeIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { diaSemanaCurto, horaCurta } from "#/lib/painel.ts";
import { cn } from "#/lib/utils.ts";

/** Cor forte da pessoa (igual aos botões Creusa/Mário). Os dois juntos = verde. */
export function corForte(deQuem: string): string {
  if (deQuem === "Creusa") return "bg-[oklch(0.5_0.15_305)] text-white";
  if (deQuem === "Mário")
    return "bg-[oklch(0.82_0.16_85)] text-[oklch(0.3_0.06_70)]";
  return "bg-primary text-primary-foreground";
}

const GENERICOS = /^(retorno|revisão|revisao|primeira consulta)$/i;

/**
 * Quebra o título da planilha em linhas organizadas. A 1ª linha (negrito)
 * é O QUE é o evento; cada parte separada por travessão vira uma linha.
 * - Parte genérica no começo ("Retorno – Urologista") vai para o fim entre
 *   parênteses: "Urologista (retorno)".
 * - Parênteses com nome de profissional "(Dra. Simone)" viram linha própria,
 *   sem parênteses; outros parênteses ficam na mesma linha.
 * - "Dr./Dra." no meio do texto começa linha nova.
 */
export function linhasTitulo(t: string): Array<string> {
  let partes = t
    .split(/\s+[–—-]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (partes.length > 1 && GENERICOS.test(partes[0]!)) {
    const g = partes[0]!.toLowerCase();
    partes = partes.slice(1);
    partes[0] = partes[0]!.replace(/^(.*?)(\s+Dra?\.\s.*)?$/, `$1 (${g})$2`);
  }
  const out: Array<string> = [];
  for (const parte of partes) {
    const m = /^(.*?)\s*\((Dra?\.\s[^)]*)\)\s*(.*)$/.exec(parte);
    const pedacos = m ? [m[1] ?? "", m[2] ?? "", m[3] ?? ""] : [parte];
    for (const p of pedacos) {
      for (const q of p.split(/\s+(?=Dra?\.\s)/)) {
        const x = q.trim();
        if (x) out.push(x);
      }
    }
  }
  return out.length ? out : [t];
}

/** "Urologista (retorno)" -> negrito "Urologista" + "(retorno)" mais leve. */
function ComParenteses({ texto }: { texto: string }) {
  const m = /^(.*?)\s*(\([^)]*\))$/.exec(texto);
  if (!m || !m[1]) return <>{texto}</>;
  return (
    <>
      {m[1]} <span className="font-medium opacity-90">{m[2]}</span>
    </>
  );
}

export function TituloCompromisso({ titulo }: { titulo: string }) {
  const [primeira = "", ...resto] = linhasTitulo(titulo);
  return (
    <div className="min-w-0">
      <p className="text-lg leading-snug font-bold min-[400px]:text-xl md:text-2xl">
        <ComParenteses texto={primeira} />
      </p>
      {resto.map((l, i) => (
        <p
          key={i}
          className="text-base leading-snug font-medium opacity-90 min-[400px]:text-lg md:text-xl"
        >
          {l}
        </p>
      ))}
    </div>
  );
}

/** Bolinha da data: dia, mês, dia da semana e hora. */
export function BolinhaData({
  dia,
  mes,
  quando,
  hora,
  className,
}: {
  dia: string;
  mes: string;
  quando: string;
  hora: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-[4.25rem] shrink-0 flex-col items-center self-start rounded-2xl bg-white/25 px-1 py-2.5 min-[400px]:w-20 md:w-24",
        className,
      )}
    >
      <span className="text-[2rem] leading-none font-bold min-[400px]:text-4xl">
        {dia}
      </span>
      <span className="text-base font-semibold uppercase">{mes}</span>
      <span className="mt-1.5 w-full border-t border-current/30 pt-1.5 text-center text-lg leading-tight font-semibold">
        {diaSemanaCurto(quando)}
      </span>
      {hora ? (
        <span className="text-lg leading-tight font-semibold">
          {horaCurta(hora)}
        </span>
      ) : null}
    </div>
  );
}

/** Etiqueta do tipo, com ícone: Consulta médica, Visita TDN, Consulta TDN, Exames. */
export function tipoVisual(a: {
  tipo: string;
  compromisso: string;
}): { icon: LucideIcon; texto: string } | null {
  const t = a.compromisso.toLowerCase();
  const tipo = a.tipo.toLowerCase();
  if (/\btdn\b/.test(t)) {
    if (t.includes("visita") || t.includes("domicil"))
      return { icon: PersonStandingIcon, texto: "Visita TDN" };
    return { icon: StethoscopeIcon, texto: "Consulta TDN" };
  }
  if (tipo.includes("exame") || t.includes("exame"))
    return { icon: FlaskConicalIcon, texto: "Exames" };
  if (tipo.includes("consulta"))
    return { icon: StethoscopeIcon, texto: "Consulta médica" };
  if (a.tipo) return { icon: MapPinIcon, texto: a.tipo };
  return null;
}

export function TipoBadge({
  tipo,
  compromisso,
  className,
}: {
  tipo: string;
  compromisso: string;
  className?: string;
}) {
  const v = tipoVisual({ tipo, compromisso });
  if (!v) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[length:0.8rem] font-semibold whitespace-nowrap text-slate-900 md:gap-1.5 md:px-3 md:text-sm",
        className,
      )}
    >
      <v.icon className="size-3.5 md:size-4" />
      {v.texto}
    </span>
  );
}
