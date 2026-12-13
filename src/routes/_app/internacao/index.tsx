import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRightIcon, HospitalIcon, MegaphoneIcon, NotebookPenIcon, UtensilsCrossedIcon } from "lucide-react";
import { hojeISO, listDiario, listInternacoes, podeEscreverNoticias } from "#/lib/painel.ts";
import { Titulo, Vazio } from "#/components/painel.tsx";
import { CartaoInternacao } from "#/components/internacao.tsx";

export const Route = createFileRoute("/_app/internacao/")({
  loader: async () => {
    const [internados, diario] = await Promise.all([listInternacoes(), listDiario()]);
    return { internados, ultima: diario.at(-1) ?? null };
  },
  component: Internacao,
});

/** "7h às 8h30" ou "07:00 às 08:30" -> "07:00 às 08:30" */
const hora = (t: string) =>
  t.replace(
    /\b(\d{1,2})(?:h|:)(\d{2})?\b(?:min)?/g,
    (_, h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`,
  );

function Internacao() {
  const { internados, ultima } = Route.useLoaderData();
  const hoje = hojeISO();
  const quando = (dia: string) => {
    if (dia === hoje) return "hoje";
    const [, m, d] = dia.split("-");
    return `${d}/${m}`;
  };
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Titulo
        icon={HospitalIcon}
        titulo="Internação"
        subtitulo="Tudo sobre a internação"
        cor="bg-red-100 text-red-700"
      />
      {internados.length === 0 ? (
        <Vazio>Ninguém internado agora.</Vazio>
      ) : (
        internados.map((i) => (
          <section key={i.id} className="space-y-4">
            <CartaoInternacao i={i} seta={false} />
            <Link
              to="/internacao/diario"
              search={(s) => ({ p: s.p })}
              className="block rounded-3xl border-2 border-[oklch(0.55_0.2_25)] bg-card p-4 shadow-xs md:p-5"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <NotebookPenIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg leading-snug font-bold whitespace-nowrap min-[400px]:text-xl">
                    Diário da Internação
                  </h2>
                  <p className="text-base leading-snug font-medium text-muted-foreground">
                    Dia a dia {i.deQuem === "Mário" ? "do pai" : i.deQuem === "Creusa" ? "da mãe" : `de ${i.deQuem}`}
                  </p>
                </div>
                <ChevronRightIcon className="size-6 shrink-0 text-red-700" />
              </div>
              {ultima ? (
                <div className="mt-3 rounded-2xl bg-red-50 px-4 py-2.5 dark:bg-red-950">
                  <p>
                    <span className="font-semibold">Último:</span>{" "}
                    {quando(ultima.dia)}, {ultima.hora} · {ultima.quem}
                  </p>
                  <p className="line-clamp-2">{ultima.texto}</p>
                </div>
              ) : null}
            </Link>
            {podeEscreverNoticias() ? (
              <Link
                to="/internacao/noticias"
                search={(s) => ({ p: s.p })}
                className="flex items-center gap-3 rounded-3xl border-2 border-[oklch(0.55_0.2_25)] bg-card p-4 shadow-xs md:p-5"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <MegaphoneIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg leading-snug font-bold min-[400px]:text-xl">Notícias para amigos</h2>
                  <p className="text-base leading-snug font-medium text-muted-foreground">
                    Página com link aberto · só você escreve
                  </p>
                </div>
                <ChevronRightIcon className="size-6 shrink-0 text-red-700" />
              </Link>
            ) : null}
            <div className="grid gap-4 md:grid-cols-2">
              {i.refeicoes.length ? (
                <div className="rounded-3xl border bg-card p-4 shadow-xs md:p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                      <UtensilsCrossedIcon className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-xl leading-snug font-bold">
                        Refeições
                      </h2>
                      <p className="text-base leading-snug font-medium text-muted-foreground">
                        Do acompanhante
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {i.refeicoes.map((r) => (
                      <li
                        key={r.nome}
                        className="flex items-baseline justify-between gap-3 rounded-2xl bg-muted px-4 py-2.5 text-lg"
                      >
                        <span className="font-semibold">{r.nome}</span>
                        <span className="whitespace-nowrap">
                          {hora(r.horario)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
