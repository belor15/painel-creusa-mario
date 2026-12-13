import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { CheckIcon, ChevronLeftIcon, CopyIcon, ExternalLinkIcon, PencilIcon, PlusIcon } from "lucide-react";
import {
  agoraHora,
  hojeISO,
  listInternacoes,
  listNoticias,
  noticiar,
  podeEscreverNoticias,
} from "#/lib/painel.ts";
import { BOLINHA, COMO, REFEICOES, TIPOS } from "#/lib/noticias.ts";
import type { Noticia, Tipo } from "#/lib/noticias.ts";
import { DIAS_LONGOS, DiaANoite, ListaNoticias, VERMELHO, data } from "#/components/noticias.tsx";
import { cn } from "#/lib/utils.ts";

export const Route = createFileRoute("/_app/internacao/noticias/")({
  validateSearch: (s: Record<string, unknown>): { dia?: string } => ({
    dia: typeof s.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.dia) ? s.dia : undefined,
  }),
  loader: async () => {
    const [noticias, internados] = await Promise.all([listNoticias(), listInternacoes()]);
    return { noticias, deQuem: internados[0]?.deQuem ?? "Mário" };
  },
  component: Noticias,
});

/** Endereço da página aberta (sem a chave da Nanda). */
function linkAmigos(): string {
  return `${location.origin}${location.pathname.replace(/[^/]*$/, "")}noticias/`;
}

function Noticias() {
  const { noticias, deQuem } = Route.useLoaderData();
  const { dia: diaBusca } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const hoje = hojeISO();
  const dia = diaBusca && diaBusca <= hoje ? diaBusca : hoje;
  const ir = (novo: string) => {
    if (novo > hoje) return;
    void navigate({ search: (s) => ({ ...s, dia: novo === hoje ? undefined : novo }), replace: true });
  };
  const doDia = noticias.filter((n) => n.dia === dia);
  const [aberto, setAberto] = useState<Noticia | "nova" | null>(null);
  const [copiado, setCopiado] = useState(false);
  const escreve = podeEscreverNoticias();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 pb-28 md:pb-6">
      <Link to="/internacao" search={true} className="inline-flex items-center gap-1 text-lg font-semibold">
        <ChevronLeftIcon className="size-5" />
        Internação
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Notícias para amigos</h1>
        <p className="text-base font-medium text-muted-foreground">
          Só você escreve. Os amigos veem pelo link, sem instalar nada.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(linkAmigos()).then(() => {
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2500);
            });
          }}
          className="flex items-center justify-center gap-2 rounded-full border-2 border-[oklch(0.55_0.2_25)] bg-card py-3 font-bold text-red-800 dark:text-red-200"
        >
          {copiado ? <CheckIcon className="size-5" /> : <CopyIcon className="size-5" />}
          {copiado ? "Link copiado" : "Copiar link"}
        </button>
        <a
          href={linkAmigos()}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-full border-2 bg-card py-3 font-bold"
        >
          <ExternalLinkIcon className="size-5" />
          Ver página
        </a>
      </div>

      <DiaANoite
        dia={dia}
        hoje={hoje}
        ir={ir}
        comNoticia={new Set(noticias.map((n) => n.dia))}
        quantas={doDia.length}
        bloquearArrasto={aberto !== null}
      >
        <ListaNoticias
          lista={doDia}
          nome={deQuem}
          acao={
            escreve
              ? (n) => (
                  <button
                    type="button"
                    onClick={() => setAberto(n)}
                    className="flex items-center gap-1 rounded-full px-2 py-1 text-sm text-muted-foreground"
                  >
                    <PencilIcon className="size-4" /> Corrigir
                  </button>
                )
              : undefined
          }
        />
      </DiaANoite>

      {escreve ? (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:p-0">
          <button
            type="button"
            onClick={() => setAberto("nova")}
            className={cn("flex w-full items-center justify-center gap-2 rounded-full py-4 text-lg font-bold shadow-lg", VERMELHO)}
          >
            <PlusIcon className="size-6" strokeWidth={3} />
            Escrever notícia
          </button>
        </div>
      ) : null}

      {aberto ? (
        <Escrever
          dia={dia}
          hoje={hoje}
          deQuem={deQuem}
          noticia={aberto === "nova" ? null : aberto}
          fechar={() => setAberto(null)}
        />
      ) : null}
    </div>
  );
}

/** Refeição mais provável pela hora de agora. */
function refeicaoDaHora(hora: string): string {
  const h = Number(hora.slice(0, 2));
  if (h < 10) return "Café da manhã";
  if (h < 15) return "Almoço";
  if (h < 18) return "Lanche";
  if (h < 22) return "Jantar";
  return "Ceia";
}

function Escrever({
  dia,
  hoje,
  deQuem,
  noticia,
  fechar,
}: {
  dia: string;
  hoje: string;
  deQuem: string;
  noticia: Noticia | null;
  fechar: () => void;
}) {
  const router = useRouter();
  const horaInicial = noticia?.hora ?? (dia === hoje ? agoraHora() : "");
  const [tipo, setTipo] = useState<Tipo>(noticia?.tipo ?? "Refeição");
  const [refeicao, setRefeicao] = useState(noticia?.refeicao || refeicaoDaHora(horaInicial || "12:00"));
  const [como, setComo] = useState(noticia?.como ?? "");
  const [texto, setTexto] = useState(noticia?.texto ?? "");
  const [hora, setHora] = useState(horaInicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [tirar, setTirar] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const ehRefeicao = tipo === "Refeição";
  useEffect(() => {
    if (!ehRefeicao) campo.current?.focus();
  }, [ehRefeicao]);
  const d = data(dia);
  const pronto =
    /^\d{2}:\d{2}$/.test(hora) && !salvando && (ehRefeicao ? como !== "" : texto.trim() !== "");

  async function salvar(fora = false) {
    if (!fora && !pronto) return;
    setSalvando(true);
    setErro("");
    try {
      await noticiar({
        dia,
        hora,
        tipo,
        refeicao: ehRefeicao ? refeicao : "",
        como: ehRefeicao ? como : "",
        texto: ehRefeicao ? "" : texto.trim(),
        deQuem,
        linha: noticia?.id,
        fora,
      });
      await router.invalidate();
      fechar();
    } catch {
      setErro("Não consegui salvar. Confira a internet e tente de novo.");
      setSalvando(false);
    }
  }

  const chip = (ativo: boolean) =>
    cn(
      "rounded-full border-2 px-2 py-2 text-base font-semibold whitespace-nowrap",
      ativo ? "border-[oklch(0.55_0.2_25)] bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100" : "bg-card",
    );

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40 md:items-center md:justify-center" onClick={fechar}>
      <div
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] bg-background p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl md:max-w-lg md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold">{noticia ? "Corrigir notícia" : "Nova notícia"}</h2>
        <div className="mt-1 mb-4 flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>
            {dia === hoje ? "Hoje" : DIAS_LONGOS[d.getUTCDay()]}, {String(d.getUTCDate()).padStart(2, "0")}/
            {String(d.getUTCMonth() + 1).padStart(2, "0")} às
          </span>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            aria-label="Hora"
            className="rounded-xl border-2 bg-card px-2 py-1 text-lg font-bold text-foreground"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {TIPOS.map((t) => (
            <button key={t} type="button" onClick={() => setTipo(t)} className={chip(tipo === t)}>
              {t}
            </button>
          ))}
        </div>

        {ehRefeicao ? (
          <>
            <p className="mt-4 mb-2 font-semibold">Qual refeição?</p>
            <div className="flex flex-wrap gap-2">
              {REFEICOES.map((r) => (
                <button key={r} type="button" onClick={() => setRefeicao(r)} className={chip(refeicao === r)}>
                  {r}
                </button>
              ))}
            </div>
            <p className="mt-4 mb-2 font-semibold">Como ele comeu?</p>
            <div className="space-y-2">
              {COMO.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setComo(c.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-medium",
                    como === c.id ? "border-[oklch(0.55_0.2_25)] bg-red-50 dark:bg-red-950" : "bg-card",
                  )}
                >
                  <span className={cn("size-6 shrink-0 rounded-full", BOLINHA[c.cor])} />
                  {c.frase(deQuem)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <textarea
            ref={campo}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={
              tipo === "Fisioterapia"
                ? "O que a fisioterapeuta fez ou disse?"
                : tipo === "Avaliação médica"
                  ? "O que o médico avaliou?"
                  : "Recado para os amigos"
            }
            rows={5}
            className="mt-4 w-full rounded-2xl border-2 bg-card p-3 text-lg leading-snug outline-none focus:border-[oklch(0.55_0.2_25)]"
          />
        )}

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
        {noticia ? (
          tirar ? (
            <div className="mt-3 rounded-2xl bg-red-50 p-3 dark:bg-red-950">
              <p className="font-medium">Tirar esta notícia da página dos amigos? Ela continua guardada na planilha.</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setTirar(false)} className="flex-1 rounded-full bg-card py-2.5 font-bold">
                  Não
                </button>
                <button
                  type="button"
                  onClick={() => void salvar(true)}
                  disabled={salvando}
                  className={cn("flex-1 rounded-full py-2.5 font-bold", VERMELHO)}
                >
                  Sim, tirar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTirar(true)}
              className="mt-3 w-full py-2 text-center font-semibold text-red-700 dark:text-red-300"
            >
              Tirar da página dos amigos
            </button>
          )
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            A hora é a de agora; troque se aconteceu antes. Aparece na hora para quem tem o link.
          </p>
        )}
      </div>
    </div>
  );
}
