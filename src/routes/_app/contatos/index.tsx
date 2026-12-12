import { createFileRoute } from "@tanstack/react-router";
import { MessageCircleIcon, PhoneIcon } from "lucide-react";
import { listContatos } from "#/lib/painel.ts";
import { Button } from "#/components/ui/button.tsx";
import { CORES, Titulo, Vazio } from "#/components/painel.tsx";

export const Route = createFileRoute("/_app/contatos/")({
  loader: () => listContatos(),
  component: Contatos,
});

type Item = Awaited<ReturnType<typeof listContatos>>[number];

/** "Dr. Marcelo Augusto (neurologista)": nome em negrito, a especialidade embaixo. */
function NomeContato({ nome }: { nome: string }) {
  const m = nome.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (!m) return <h3 className="text-lg leading-snug font-bold">{nome}</h3>;
  const esp = m[2] ?? "";
  return (
    <div>
      <h3 className="text-lg leading-snug font-bold">{m[1]}</h3>
      <p className="text-base leading-snug font-medium">
        {esp.charAt(0).toUpperCase() + esp.slice(1)}
      </p>
    </div>
  );
}

function linkTelefone(
  tipo: string,
  numero: string,
): { href: string; whats: boolean } {
  const dig = numero.replace(/\D/g, "");
  if (tipo.toLowerCase().includes("whatsapp"))
    return { href: `https://wa.me/55${dig}`, whats: true };
  if (dig.length >= 10 && !dig.startsWith("0"))
    return { href: `tel:+55${dig}`, whats: false };
  return { href: `tel:${dig}`, whats: false };
}

function Contatos() {
  const itens = Route.useLoaderData();
  const grupos: Array<{ nome: string; itens: Array<Item> }> = [];
  for (const it of itens) {
    let g = grupos.find((x) => x.nome === it.grupo);
    if (!g) {
      g = { nome: it.grupo, itens: [] };
      grupos.push(g);
    }
    g.itens.push(it);
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <Titulo
        icon={PhoneIcon}
        titulo="Contatos"
        subtitulo="Toque no número para ligar ou mandar mensagem"
        cor={CORES.contatos}
      />
      {grupos.length === 0 ? (
        <Vazio>Nenhum contato salvo.</Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.nome} className="space-y-3">
            <h2 className="text-xl font-semibold">{g.nome}</h2>
            <ul className="space-y-3">
              {g.itens.map((c) => (
                <li
                  key={c.id}
                  className="rounded-2xl border bg-card p-4 shadow-xs md:p-5"
                >
                  <NomeContato nome={c.nome} />
                  {c.observacao ? (
                    <p className="mt-1 text-base text-muted-foreground">
                      {c.observacao}
                    </p>
                  ) : null}
                  {c.telefones.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {c.telefones.map((t) => {
                        const l = linkTelefone(t.tipo, t.numero);
                        return (
                          <Button
                            key={t.numero}
                            variant={l.whats ? "default" : "outline"}
                            size="lg"
                            className="h-auto min-h-11 max-w-full px-3.5 py-2 text-left text-base whitespace-normal"
                            render={
                              <a
                                href={l.href}
                                target={l.whats ? "_blank" : undefined}
                                rel="noreferrer"
                              />
                            }
                          >
                            {l.whats ? <MessageCircleIcon /> : <PhoneIcon />}
                            <span>
                              {t.tipo ? `${t.tipo}: ` : ""}
                              <span className="whitespace-nowrap">
                                {t.numero}
                              </span>
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
