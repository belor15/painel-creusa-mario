import { ChevronRightIcon, HospitalIcon } from "lucide-react";
import type { Internacao } from "#/lib/painel.ts";

/** Cartão vermelho forte da internação (tela inicial e topo da tela Internação). */
export function CartaoInternacao({
  i,
  seta = true,
}: {
  i: Internacao;
  seta?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-[oklch(0.55_0.2_25)] px-4 py-3 text-white shadow-sm md:px-6 md:py-4">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold tracking-wide uppercase opacity-90">
          <HospitalIcon className="size-4" />
          Internação · {i.deQuem}
        </p>
        <p className="mt-1 text-xl leading-snug font-bold md:text-2xl">
          {i.hospital}
        </p>
        <p className="flex flex-wrap gap-x-4 text-lg leading-snug">
          {i.onde ? <span className="font-semibold">{i.onde}</span> : null}
          {i.visita ? (
            <span>
              <span className="font-semibold">Visita</span> {i.visita}
            </span>
          ) : null}
        </p>
      </div>
      {seta ? <ChevronRightIcon className="size-6 shrink-0 opacity-90" /> : null}
    </div>
  );
}
