import { createFileRoute } from "@tanstack/react-router";
import { HospitalIcon, UtensilsCrossedIcon } from "lucide-react";
import { listInternacoes } from "#/lib/painel.ts";
import { Titulo, Vazio } from "#/components/painel.tsx";
import { CartaoInternacao } from "#/components/internacao.tsx";

export const Route = createFileRoute("/_app/internacao/")({
  loader: () => listInternacoes(),
  component: Internacao,
});

/** "7h às 8h30" ou "07:00 às 08:30" -> "07:00 às 08:30" */
const hora = (t: string) =>
  t.replace(
    /\b(\d{1,2})(?:h|:)(\d{2})?\b(?:min)?/g,
    (_, h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`,
  );

function Internacao() {
  const internados = Route.useLoaderData();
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
