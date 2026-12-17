import { lazy, Suspense } from "react";
import { SHELL_THEMES } from "@/features/snail/shellThemes";
import type { Racha } from "../types";

const SnailScene = lazy(() =>
  import("@/features/snail/SnailScene").then((m) => ({ default: m.SnailScene }))
);

const TOTAL_RINGS = 5;

interface TodayHeroProps {
  nombre: string;
  racha: Racha;
  pendientes: number;
}

export function TodayHero({ nombre, racha, pendientes }: TodayHeroProps) {
  const { caparazon } = racha;
  const actual = SHELL_THEMES[caparazon.actual] ?? SHELL_THEMES.classic;
  const siguiente = caparazon.siguiente ? SHELL_THEMES[caparazon.siguiente] : null;
  const rings = siguiente ? Math.round(caparazon.progreso * TOTAL_RINGS) : TOTAL_RINGS;
  const decor = racha.decoraciones.filter((d) => d.desbloqueada).map((d) => d.id);
  const dias = racha.diasActuales;

  return (
    <section
      aria-labelledby="today-title"
      className="relative flex min-h-[560px] min-w-0 flex-col gap-6 overflow-clip rounded-[32px] bg-shell-ink bg-[radial-gradient(120%_80%_at_0%_0%,rgb(74_111_165/0.55),transparent_60%)] p-6 shadow-float sm:p-10 lg:min-h-[776px] lg:grow-[1.35] lg:basis-0"
    >
      <div className="relative z-10 flex max-w-140 flex-col gap-3">
        <p className="text-[13px] leading-4.5 font-semibold tracking-[0.06em] text-shell-surface/80 uppercase">
          {actual.name} · {dias}-day streak
        </p>
        <h1
          id="today-title"
          // Re-keyed per message so the new line fades in instead of snapping
          key={pendientes > 0 ? "pendiente" : "listo"}
          className="swap-in text-[34px] leading-[1.1] font-bold tracking-[-0.025em] text-balance text-white sm:text-5xl sm:leading-[1.05]"
        >
          {pendientes > 0
            ? `Slow and steady, ${nombre}. ${pendientes} ${pendientes === 1 ? "habit" : "habits"} to go.`
            : `All done, ${nombre}. Your shell keeps growing.`}
        </h1>
      </div>

      <div className="relative z-10 flex items-center gap-4">
        <p className="text-[80px] leading-none font-semibold tracking-[-0.045em] text-white tabular-nums">
          {dias}
          <span className="text-[28px] font-medium tracking-[-0.02em] text-shell-surface/80">
            {" "}
            {dias === 1 ? "day" : "days"}
          </span>
        </p>
        <p className="max-w-48 text-[15px] leading-5.25 text-shell-surface/90">
          in a row.{" "}
          {siguiente && caparazon.diasParaSiguiente !== null
            ? `${caparazon.diasParaSiguiente} more and your ${actual.name} becomes the ${siguiente.name}.`
            : `Your ${actual.name} is fully grown.`}
        </p>
      </div>

      <div className="relative -mx-6 -mb-6 grow sm:-mx-10 sm:-mb-10">
        <Suspense fallback={<div className="size-full min-h-80" />}>
          {/* The 3D scene arrives once per visit, so it can afford a soft entrance */}
          <div className="absolute inset-0 animate-[terrarium-in_500ms_var(--ease-out)_both]">
            <SnailScene
              habitat="terrarium"
              shell={caparazon.actual}
              rings={rings}
              totalRings={TOTAL_RINGS}
              decor={decor}
              className="absolute inset-0"
            />
          </div>
        </Suspense>
        <p className="absolute top-4 left-6 z-10 hidden w-52 rounded-[20px] rounded-bl-md bg-white/70 px-4 py-3 text-[15px] leading-5 font-medium text-shell-ink shadow-raised ring-1 ring-white/50 backdrop-blur-xl backdrop-saturate-150 md:block sm:left-9 contrast-more:bg-white contrast-more:ring-shell-ink">
          {pendientes > 0
            ? "Nom nom, strawberry. Learn today and my shell keeps growing!"
            : "Nom nom! Thanks for today. See you tomorrow!"}
        </p>
      </div>
    </section>
  );
}
