import type { DiaSemana } from "../types";
import { etiquetaDia } from "../dias";
import { cn } from "@/lib/utils";

export function WeekStrip({ semana, hoyListo }: { semana: DiaSemana[]; hoyListo: boolean }) {
  return (
    <ol aria-label="Last 7 days" className="flex justify-between border-t border-shell-hairline pt-4">
      {semana.map((dia) => {
        const { inicial, descripcion } = etiquetaDia(dia);
        const listo = dia.estado === "hoy" && hoyListo;
        return (
          <li key={dia.fecha} className="flex flex-col items-center gap-1.5" aria-label={listo ? `${descripcion}, all habits done` : descripcion}>
            <span
              aria-hidden="true"
              data-estado={dia.estado}
              className={cn(
                "grid size-8 place-items-center rounded-full",
                dia.estado === "hecho" && "bg-shell-accent",
                dia.estado === "perdido" && "bg-shell-surface/60",
                dia.estado === "congelado" && "bg-shell-bg text-shell-accent ring-1 ring-shell-accent/40",
                dia.estado === "hoy" && "relative ring-2 ring-shell-accent ring-offset-2 ring-offset-white"
              )}
            >
              {dia.estado === "congelado" && <SnowflakeIcon className="size-4" />}
              {/* Today's dot fills once every habit is checked: the day's one small reward */}
              {dia.estado === "hoy" && (
                <span
                  className={cn(
                    "absolute inset-0 rounded-full bg-shell-accent transition-[opacity,scale,translate]",
                    listo
                      ? "scale-100 opacity-100 duration-500 ease-spring-bounce"
                      : "opacity-0 duration-200 ease-out motion-safe:scale-50"
                  )}
                />
              )}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "text-xs leading-4 font-medium",
                dia.estado === "hoy" ? "font-semibold text-shell-ink" : "text-shell-muted"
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
