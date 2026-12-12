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

/**
 * Quebra o título da planilha em linhas organizadas:
 * cada parte separada por travessão vira uma linha, o que está entre
 * parênteses vai para a linha de baixo (sem os parênteses) e "Dr./Dra."
 * começa linha nova.
 * "Visita domiciliar TDN – Fisioterapeuta – Dra. Simone Zicari"
 *   -> ["Visita domiciliar TDN", "Fisioterapeuta", "Dra. Simone Zicari"]
 */
export function linhasTitulo(t: string): Array<string> {
  const out: Array<string> = [];
  for (const parte of t.split(/\s+[–—-]\s+/)) {
    const m = /^(.*?)\s*\(([^)]*)\)\s*(.*)$/.exec(parte);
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

export function TituloCompromisso({ titulo }: { titulo: string }) {
  const [primeira, ...resto] = linhasTitulo(titulo);
  return (
    <div className="min-w-0">
      <p className="text-xl leading-snug font-bold md:text-2xl">{primeira}</p>
      {resto.map((l, i) => (
        <p
          key={i}
          className="text-lg leading-snug font-medium opacity-90 md:text-xl"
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
}: {
  dia: string;
  mes: string;
  quando: string;
  hora: string;
}) {
  return (
    <div className="flex w-20 shrink-0 flex-col items-center self-start rounded-2xl bg-white/25 px-1 py-2.5 md:w-24">
      <span className="text-4xl leading-none font-bold">{dia}</span>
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
        "inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-0.5 text-sm font-semibold text-slate-900",
        className,
      )}
    >
      <v.icon className="size-4" />
      {v.texto}
    </span>
  );
}
