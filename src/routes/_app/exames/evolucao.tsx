import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChartLineIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
} from "lucide-react";
import { GRUPOS_EVOLUCAO, listEvolucao } from "#/lib/painel.ts";
import type { Medicao, SerieExame } from "#/lib/painel.ts";
import { combina } from "#/lib/pessoa.ts";
import { usePessoa } from "#/lib/use-pessoa.ts";
import { Button } from "#/components/ui/button.tsx";
import { CORES, Titulo, Vazio } from "#/components/painel.tsx";
import { corForte } from "#/components/compromisso.tsx";
import { cn } from "#/lib/utils.ts";

export const Route = createFileRoute("/_app/exames/evolucao")({
  validateSearch: (s: Record<string, unknown>): { x?: string } => ({
    x: typeof s.x === "string" && s.x !== "" ? s.x : undefined,
  }),
  loader: () => listEvolucao(),
  component: Evolucao,
});

/** Para que serve cada exame, em uma frase simples. */
const PARA_QUE: Record<string, string> = {
  Hemoglobina: "Mostra se há anemia. É o que leva oxigênio no sangue.",
  Hemácias: "Glóbulos vermelhos. Baixos junto com a hemoglobina indicam anemia.",
  Leucócitos: "Glóbulos brancos, a defesa do corpo. Sobem com infecção.",
  Plaquetas: "Ajudam o sangue a coagular.",
  Creatinina: "Mostra como o rim filtra. Também cai quando há pouco músculo.",
  Ureia: "Rim e hidratação. Sobe com pouca água.",
  "Cistatina C": "Mede o rim sem depender do músculo.",
  Sódio: "Sal do sangue. Muda com desidratação.",
  Potássio: "Importante para o coração e os músculos.",
  Magnésio: "Mineral dos músculos e nervos.",
  Fósforo: "Mineral dos ossos.",
  Cálcio: "Mineral dos ossos.",
  "Cálcio iônico": "A parte do cálcio que o corpo usa na hora.",
  "PCR (proteína C reativa)": "Mostra inflamação ou infecção. Quanto mais baixo, melhor.",
  Glicose: "Açúcar no sangue.",
  "Hemoglobina glicada": "Média do açúcar dos últimos 3 meses.",
  TGO: "Fígado e músculo.",
  TGP: "Fígado.",
  "Gama GT": "Fígado e vias da bile.",
  "Fosfatase alcalina": "Fígado e ossos.",
  "Bilirrubina total": "Fígado e bile.",
  Albumina: "Proteína que mostra se a alimentação está suficiente.",
  "Proteínas totais": "Nutrição e defesa do corpo.",
  TSH: "Controla a tireoide. Alto indica tireoide lenta.",
  "T4 livre": "Hormônio da tireoide.",
  "Vitamina D": "Ossos e músculos. Para idosos, o ideal é de 30 a 60.",
  "Vitamina B12": "Nervos, memória e sangue.",
  "CK (creatinoquinase)": "Sobe quando há esforço ou lesão no músculo.",
  "CPK (creatinoquinase)": "Sobe quando há esforço ou lesão no músculo.",
};

const COR_LINHA: Record<string, string> = {
  Creusa: "oklch(0.5 0.15 305)",
  Mário: "oklch(0.62 0.15 70)",
};

// ---------- números e faixa normal ----------

function fmt(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** Faixa do exame mais recente que tiver faixa. */
function faixa(s: SerieExame): { min: number | null; max: number | null } {
  for (let i = s.medicoes.length - 1; i >= 0; i--) {
    const m = s.medicoes[i]!;
    if (m.minimo !== null || m.maximo !== null) return { min: m.minimo, max: m.maximo };
  }
  return { min: null, max: null };
}

type Estado = "normal" | "baixo" | "alto" | "sem";

function estado(m: Medicao): Estado {
  if (m.minimo === null && m.maximo === null) return "sem";
  if (m.minimo !== null && m.valor < m.minimo) return "baixo";
  if (m.maximo !== null && m.valor > m.maximo) return "alto";
  return "normal";
}

const ESTADO_TXT: Record<Estado, string> = {
  normal: "Normal",
  baixo: "Abaixo do normal",
  alto: "Acima do normal",
  sem: "",
};

const ESTADO_COR: Record<Estado, string> = {
  normal: "bg-emerald-100 text-emerald-900",
  baixo: "bg-red-100 text-red-900",
  alto: "bg-red-100 text-red-900",
  sem: "bg-muted",
};

function textoFaixa(min: number | null, max: number | null, un: string): string {
  if (min !== null && max !== null) return `${fmt(min)} a ${fmt(max)} ${un}`;
  if (max !== null) return `até ${fmt(max)} ${un}`;
  if (min !== null) return `acima de ${fmt(min)} ${un}`;
  return "";
}

function valorMostrado(m: Medicao): string {
  return m.obs.startsWith("menor que") ? `menos de ${fmt(m.valor)}` : fmt(m.valor);
}

function dataCurtinha(iso: string, comAno: boolean): string {
  const [a, m, d] = iso.split("-");
  return comAno ? `${d}/${m}/${a?.slice(2)}` : `${d}/${m}`;
}

// ---------- gráfico ----------

function Grafico({ s }: { s: SerieExame }) {
  const pts = s.medicoes;
  const { min, max } = faixa(s);
  const cor = COR_LINHA[s.deQuem] ?? "oklch(0.45 0.08 185)";
  const anos = new Set(pts.map((p) => p.dataISO.slice(0, 4)));
  const comAno = anos.size > 1;

  const rolar = useRef<HTMLDivElement>(null);
  const [caixa, setCaixa] = useState(320);
  useEffect(() => {
    const el = rolar.current;
    if (!el) return;
    const medir = () => setCaixa(el.clientWidth);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = rolar.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [s.chave, caixa]);
  const passo = 68;
  const esq = 26;
  const dir = 42;
  const largura = Math.max(caixa, esq + dir + passo * Math.max(pts.length - 1, 1));
  const altura = 228;
  const topo = 26;
  const base = altura - 58;

  const valores = pts.map((p) => p.valor);
  let lo = Math.min(...valores, ...(min !== null ? [min] : []));
  let hi = Math.max(...valores, ...(max !== null ? [max] : []));
  if (min === null && max !== null) lo = Math.min(lo, 0);
  const folga = (hi - lo || Math.abs(hi) || 1) * 0.15;
  lo -= folga;
  hi += folga;
  if (lo < 0 && Math.min(...valores) >= 0) lo = 0;
  const y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - topo);
  const x = (i: number) =>
    pts.length === 1 ? largura / 2 : esq + 12 + i * ((largura - esq - dir - 12) / (pts.length - 1));

  const yMin = min !== null ? y(min) : base;
  const yMax = max !== null ? y(max) : topo - 10;
  const caminho = pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.valor)}`).join(" ");

  return (
    <div ref={rolar} className="-mx-1 overflow-x-auto pb-1">
      <svg
        width={largura}
        height={altura}
        viewBox={`0 0 ${largura} ${altura}`}
        className="block"
        role="img"
        aria-label={`Gráfico de ${s.exame}`}
      >
        {min !== null || max !== null ? (
          <>
            <rect
              x={0}
              y={Math.min(yMax, yMin)}
              width={largura}
              height={Math.abs(yMin - yMax)}
              fill="oklch(0.93 0.06 150)"
            />
            {max !== null ? (
              <line x1={0} x2={largura} y1={yMax} y2={yMax} stroke="oklch(0.7 0.1 150)" strokeDasharray="4 4" />
            ) : null}
            {min !== null ? (
              <line x1={0} x2={largura} y1={yMin} y2={yMin} stroke="oklch(0.7 0.1 150)" strokeDasharray="4 4" />
            ) : null}
          </>
        ) : null}
        <line x1={0} x2={largura} y1={base} y2={base} stroke="oklch(0.85 0 0)" />
        <path d={caminho} fill="none" stroke={cor} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => {
          const e = estado(p);
          const fora = e === "baixo" || e === "alto";
          const cx = x(i);
          const cy = y(p.valor);
          return (
            <g key={p.id}>
              <circle cx={cx} cy={cy} r={7} fill={fora ? "oklch(0.58 0.21 25)" : cor} stroke="white" strokeWidth={2.5} />
              <text
                x={cx}
                y={cy - 13}
                textAnchor="middle"
                fontSize={14}
                fontWeight={700}
                fill={fora ? "oklch(0.5 0.2 25)" : "oklch(0.25 0.02 200)"}
              >
                {p.obs.startsWith("menor que") ? `<${fmt(p.valor)}` : fmt(p.valor)}
              </text>
              <text x={cx} y={base + 20} textAnchor="middle" fontSize={13} fill="oklch(0.45 0.02 200)">
                {dataCurtinha(p.dataISO, comAno && (i === 0 || pts[i - 1]!.dataISO.slice(0, 4) !== p.dataISO.slice(0, 4)))}
              </text>
              <text x={cx} y={base + 38} textAnchor="middle" fontSize={12} fontWeight={700} fill="oklch(0.35 0.02 200)">
                {p.local}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Linhazinha pequena para o cartão da lista. */
function Mini({ s }: { s: SerieExame }) {
  const pts = s.medicoes;
  if (pts.length < 2) return null;
  const w = 76;
  const h = 32;
  const vs = pts.map((p) => p.valor);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const y = (v: number) => (hi === lo ? h / 2 : h - 4 - ((v - lo) / (hi - lo)) * (h - 8));
  const x = (i: number) => 4 + (i * (w - 8)) / (pts.length - 1);
  const cor = COR_LINHA[s.deQuem] ?? "currentColor";
  const ult = pts.at(-1)!;
  const fora = estado(ult) === "baixo" || estado(ult) === "alto";
  return (
    <svg width={w} height={h} className="shrink-0" aria-hidden>
      <path
        d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.valor)}`).join(" ")}
        fill="none"
        stroke={cor}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x(pts.length - 1)} cy={y(ult.valor)} r={4} fill={fora ? "oklch(0.58 0.21 25)" : cor} />
    </svg>
  );
}

function Seta({ s }: { s: SerieExame }) {
  const n = s.medicoes.length;
  if (n < 2) return null;
  const a = s.medicoes[n - 2]!.valor;
  const b = s.medicoes[n - 1]!.valor;
  const Icone = b > a ? ArrowUpIcon : b < a ? ArrowDownIcon : ArrowRightIcon;
  const txt = b > a ? "subiu" : b < a ? "caiu" : "igual";
  return (
    <span className="inline-flex items-center gap-0.5 text-base font-medium text-muted-foreground">
      <Icone className="size-4" />
      {txt}
    </span>
  );
}

// ---------- telas ----------

function CartaoSerie({ s }: { s: SerieExame }) {
  const ult = s.medicoes.at(-1)!;
  const e = estado(ult);
  const fora = e === "baixo" || e === "alto";
  return (
    <Link
      to="/exames/evolucao"
      search={(q) => ({ p: q.p, x: s.chave })}
      className="flex items-center gap-2 rounded-2xl bg-card px-4 py-3 text-card-foreground shadow-xs transition hover:bg-muted"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg leading-snug font-bold">{s.exame}</h3>
          <div className="shrink-0 text-right">
            <p className={cn("text-xl leading-tight font-bold", fora ? "text-red-700" : "")}>
              {valorMostrado(ult)}
            </p>
            <p className="text-xs leading-tight whitespace-nowrap text-muted-foreground">{s.unidade}</p>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-2">
          {e !== "sem" ? (
            <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", ESTADO_COR[e])}>
              {e === "normal" ? "Normal" : e === "baixo" ? "Baixo" : "Alto"}
            </span>
          ) : null}
          <Seta s={s} />
          <span className="flex-1" />
          <Mini s={s} />
        </div>
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function ordemGrupo(a: string, b: string): number {
  const ia = GRUPOS_EVOLUCAO.indexOf(a);
  const ib = GRUPOS_EVOLUCAO.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
}

function BlocoPessoa({ deQuem, series }: { deQuem: string; series: Array<SerieExame> }) {
  const varias = series.filter((s) => s.medicoes.length > 1);
  const uma = series
    .filter((s) => s.medicoes.length === 1)
    .sort((a, b) => ordemGrupo(a.grupo, b.grupo) || a.exame.localeCompare(b.exame));
  const grupos = [...new Set(varias.map((s) => s.grupo))].sort(ordemGrupo);
  return (
    <section className={cn("space-y-4 rounded-3xl p-4 md:p-6", corForte(deQuem))}>
      <h2 className="text-2xl font-bold">{deQuem}</h2>
      {grupos.map((g) => (
        <div key={g} className="space-y-2">
          <h3 className="text-sm font-bold tracking-wide uppercase opacity-90">{g}</h3>
          <div className="grid gap-2 md:grid-cols-2">
            {varias
              .filter((s) => s.grupo === g)
              .sort((a, b) => b.medicoes.length - a.medicoes.length || a.exame.localeCompare(b.exame))
              .map((s) => (
                <CartaoSerie key={s.chave} s={s} />
              ))}
          </div>
        </div>
      ))}
      {uma.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-bold tracking-wide uppercase opacity-90">
            Só uma medição até agora
          </h3>
          <div className="flex flex-wrap gap-2">
            {uma.map((s) => (
              <Link
                key={s.chave}
                to="/exames/evolucao"
                search={(q) => ({ p: q.p, x: s.chave })}
                className="rounded-full bg-card px-3 py-1.5 text-base font-semibold text-card-foreground shadow-xs hover:bg-muted"
              >
                {s.exame}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Detalhe({ s }: { s: SerieExame }) {
  const { min, max } = faixa(s);
  const ult = s.medicoes.at(-1)!;
  const e = estado(ult);
  const lista = [...s.medicoes].reverse();
  const explica = PARA_QUE[s.exame];
  return (
    <div className="space-y-4">
      <Button
        variant="outline"
        size="lg"
        className="h-12 px-5 text-lg"
        render={<Link to="/exames/evolucao" search={(q) => ({ p: q.p })} />}
      >
        <ArrowLeftIcon />
        Voltar
      </Button>

      <section className={cn("space-y-1 rounded-3xl p-4 md:p-6", corForte(s.deQuem))}>
        <p className="text-base font-semibold opacity-90">{s.deQuem}</p>
        <h2 className="text-2xl leading-tight font-bold">{s.exame}</h2>
        {explica ? <p className="text-base leading-snug opacity-95">{explica}</p> : null}
      </section>

      <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-xs md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg">
            Último: <span className="font-bold">{valorMostrado(ult)} {s.unidade}</span>
          </span>
          {e !== "sem" ? (
            <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", ESTADO_COR[e])}>
              {ESTADO_TXT[e]}
            </span>
          ) : null}
        </div>
        <Grafico s={s} />
        {min !== null || max !== null ? (
          <p className="flex items-center gap-2 text-base text-muted-foreground">
            <span className="inline-block h-4 w-6 shrink-0 rounded-sm bg-[oklch(0.93_0.06_150)] ring-1 ring-[oklch(0.7_0.1_150)]" />
            Faixa normal: {textoFaixa(min, max, s.unidade)}
          </p>
        ) : null}
        <p className="flex items-center gap-2 text-base text-muted-foreground">
          <span className="inline-block size-4 shrink-0 rounded-full bg-[oklch(0.58_0.21_25)]" />
          Bolinha vermelha: fora do normal
        </p>
      </section>

      <h3 className="pt-2 text-xl font-semibold">Cada medição</h3>
      <ul className="space-y-2">
        {lista.map((m, i) => {
          const est = estado(m);
          const ant = lista[i + 1];
          const dif = ant ? m.valor - ant.valor : 0;
          return (
            <li key={m.id} className="rounded-2xl border bg-card p-4 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-lg leading-snug font-bold">{m.dataTexto}</p>
                  <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-semibold text-slate-800">
                    {m.local || "Local não informado"}
                  </span>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      "text-2xl leading-tight font-bold",
                      est === "baixo" || est === "alto" ? "text-red-700" : "",
                    )}
                  >
                    {valorMostrado(m)}
                  </p>
                  <p className="text-sm text-muted-foreground">{s.unidade}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-muted-foreground">
                {est !== "sem" ? (
                  <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", ESTADO_COR[est])}>
                    {ESTADO_TXT[est]}
                  </span>
                ) : null}
                {ant && dif !== 0 ? (
                  <span>
                    {dif > 0 ? "Subiu" : "Caiu"} {fmt(Math.abs(dif))} desde {ant.dataTexto.slice(0, 5)}
                  </span>
                ) : ant ? (
                  <span>Igual a {ant.dataTexto.slice(0, 5)}</span>
                ) : null}
              </div>
              {textoFaixa(m.minimo, m.maximo, s.unidade) ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Normal neste laboratório: {textoFaixa(m.minimo, m.maximo, s.unidade)}
                </p>
              ) : null}
              {m.link ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="mt-3 h-11 px-4 text-base"
                  render={<a href={m.link} target="_blank" rel="noreferrer" />}
                >
                  <ExternalLinkIcon />
                  Ver o laudo
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Evolucao() {
  const series = Route.useLoaderData();
  const { x } = Route.useSearch();
  const pessoa = usePessoa();
  const minhas = series.filter((s) => combina(s.deQuem, pessoa));
  const aberta = x ? minhas.find((s) => s.chave === x) : undefined;
  const pessoas = ["Creusa", "Mário"].filter((p) => minhas.some((s) => s.deQuem === p));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <Titulo
        icon={ChartLineIcon}
        titulo="Evolução dos exames"
        subtitulo="Como cada resultado mudou com o tempo"
        cor={CORES.exames}
      />
      {aberta ? (
        <Detalhe s={aberta} />
      ) : (
        <>
          <Button
            variant="outline"
            size="lg"
            className="h-12 px-5 text-lg"
            render={<Link to="/exames" search={(q) => ({ p: q.p })} />}
          >
            <ArrowLeftIcon />
            Voltar
          </Button>
          {pessoas.length === 0 ? (
            <Vazio>Nenhum resultado para comparar ainda.</Vazio>
          ) : (
            pessoas.map((p) => (
              <BlocoPessoa key={p} deQuem={p} series={minhas.filter((s) => s.deQuem === p)} />
            ))
          )}
        </>
      )}
    </div>
  );
}
