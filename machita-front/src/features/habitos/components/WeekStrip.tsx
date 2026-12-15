import type { DiaSemana } from "../types";
import { etiquetaDia } from "../dias";
import { cn } from "@/lib/utils";

export function WeekStrip({ semana }: { semana: DiaSemana[] }) {
  return (
    <ol aria-label="Last 7 days" className="flex justify-between pt-1.5">
      {semana.map((dia) => {
        const { inicial, descripcion } = etiquetaDia(dia);
        return (
          <li key={dia.fecha} className="flex flex-col items-center gap-1.5" aria-label={descripcion}>
            <span
              aria-hidden="true"
              data-estado={dia.estado}
              className={cn(
                "grid size-8.5 place-items-center rounded-full",
                dia.estado === "hecho" && "bg-shell-ink",
                dia.estado === "perdido" && "border-2 border-shell-muted/50",
                dia.estado === "congelado" && "border-2 border-dashed border-shell-accent text-shell-accent",
                dia.estado === "hoy" && "border-[3px] border-shell-ink bg-shell-bg ring-2 ring-shell-accent"
              )}
            >
              {dia.estado === "congelado" && <SnowflakeIcon className="size-4" />}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "font-display text-[13px] leading-4 font-semibold",
                dia.estado === "hoy" ? "text-shell-ink" : "text-shell-muted"
              )}
            >
              {inicial}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function SnowflakeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
