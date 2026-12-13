import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CartaoInternacao } from "#/components/internacao.tsx";
import { DiaANoite, ListaNoticias } from "#/components/noticias.tsx";
import { hojeRio, ordenar, paraISO, tipoValido } from "#/lib/noticias.ts";
import type { Publico } from "#/lib/noticias.ts";
import "../styles.css";

// Página aberta para amigos: só lê o card da internação e as notícias.
// O endereço da planilha responde a esta página sem chave e sem nenhum outro dado.
const API_URL: string = import.meta.env.VITE_API_URL ?? "";
const GUARDADO = "noticias-mario";

function limpar(j: Publico): Publico {
  return {
    internacao: j.internacao,
    noticias: ordenar(
      (j.noticias ?? []).map((n, i) => ({
        id: String(n.id ?? i),
        dia: paraISO(n.dia),
        hora: String(n.hora ?? "").slice(0, 5),
        tipo: tipoValido(String(n.tipo ?? "")),
        refeicao: String(n.refeicao ?? ""),
        como: String(n.como ?? ""),
        texto: String(n.texto ?? "").trim(),
      })),
    ),
  };
}

function guardado(): Publico | null {
  try {
    const t = localStorage.getItem(GUARDADO);
    return t ? (JSON.parse(t) as Publico) : null;
  } catch {
    return null;
  }
}

async function buscar(): Promise<Publico> {
  const r = await fetch(`${API_URL}?ver=noticias&t=${Date.now()}`, { redirect: "follow" });
  const j = limpar((await r.json()) as Publico);
  try {
    localStorage.setItem(GUARDADO, JSON.stringify(j));
  } catch {
    /* sem espaço */
  }
  return j;
}

function Pagina() {
  const [dados, setDados] = useState<Publico | null>(guardado);
  const [erro, setErro] = useState(false);
  const [dia, setDia] = useState<string | null>(null);
  const hoje = hojeRio();

  useEffect(() => {
    const carregar = () =>
      void buscar()
        .then((j) => {
          setDados(j);
          setErro(false);
        })
        .catch(() => setErro(true));
    carregar();
    const aoVoltar = () => document.visibilityState === "visible" && carregar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, []);

  if (!dados)
    return (
      <p className="py-20 text-center text-lg text-muted-foreground">
        {erro ? "Não consegui abrir agora. Confira a internet e tente de novo." : "Abrindo…"}
      </p>
    );

  const i = dados.internacao;
  const nome = i?.deQuem || "Mário";
  const lista = dados.noticias;
  // Abre no último dia com notícia (de manhã cedo mostra o dia anterior).
  const ultimoDia = lista.filter((n) => n.dia <= hoje).at(-1)?.dia ?? hoje;
  const diaVisto = dia && dia <= hoje ? dia : ultimoDia;
  const doDia = lista.filter((n) => n.dia === diaVisto);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10 md:pt-8">
      {i ? (
        <CartaoInternacao i={{ id: "", refeicoes: [], ...i }} seta={false} />
      ) : (
        <p className="rounded-3xl border bg-card px-4 py-6 text-center text-lg font-medium">
          {nome} não está internado no momento.
        </p>
      )}
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Diário da Internação</h1>
      <DiaANoite
        dia={diaVisto}
        hoje={hoje}
        ir={(novo) => novo <= hoje && setDia(novo)}
        comNoticia={new Set(lista.map((n) => n.dia))}
        quantas={doDia.length}
      >
        <ListaNoticias lista={doDia} nome={nome} />
      </DiaANoite>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
