import { lazy, Suspense } from "react";
import { SHELL_THEMES } from "@/features/snail/shellThemes";
import type { Racha } from "@/features/progreso/types";

const SnailScene = lazy(() => import("@/features/snail/SnailScene").then((m) => ({ default: m.SnailScene })));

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
      className="relative flex min-h-[560px] min-w-0 flex-col gap-6 overflow-clip rounded-[28px] bg-shell-ink p-6 sm:p-10 lg:min-h-[776px] lg:grow-[1.35] lg:basis-0"
    >
      <div className="relative z-10 flex max-w-140 flex-col gap-3">
        <p className="font-display text-sm leading-4.5 font-semibold tracking-[0.12em] text-shell-surface uppercase">
          {actual.name} · {dias}-day streak
        </p>
        <h1 id="today-title" className="font-display text-4xl leading-tight font-bold tracking-[-0.02em] text-shell-bg sm:text-[52px] sm:leading-14.5">
          {pendientes > 0
            ? `Slow and steady, ${nombre}. ${pendientes} ${pendientes === 1 ? "habit" : "habits"} to go.`
            : `All done, ${nombre}. Your shell keeps growing.`}
        </h1>
      </div>

      <div className="relative z-10 flex items-center gap-4">
        <p className="font-display text-[88px] leading-none font-bold tracking-[-0.03em] text-shell-bg">
          {dias}
          <span className="text-[32px] tracking-[-0.02em] text-shell-surface"> {dias === 1 ? "day" : "days"}</span>
        </p>
        <p className="max-w-45 font-body text-[15px] leading-5.25 text-shell-surface">
          in a row.{" "}
          {siguiente && caparazon.diasParaSiguiente !== null
            ? `${caparazon.diasParaSiguiente} more and your ${actual.name} becomes the ${siguiente.name}.`
            : `Your ${actual.name} is fully grown.`}
        </p>
      </div>

      <div className="relative -mx-6 -mb-6 grow sm:-mx-10 sm:-mb-10">
        <Suspense fallback={<div className="size-full min-h-80" />}>
          <SnailScene
            habitat="terrarium"
            shell={caparazon.actual}
            rings={rings}
            totalRings={TOTAL_RINGS}
            decor={decor}
            className="absolute inset-0"
          />
        </Suspense>
        <p className="absolute top-4 left-6 z-10 hidden w-50 md:block -rotate-3 rounded-t-[22px] rounded-br-[6px] rounded-bl-[22px] border-[3px] border-shell-surface bg-shell-bg px-4.5 py-3.5 font-display text-base leading-5.5 font-semibold text-shell-ink sm:left-9">
          {pendientes > 0 ? "Nom nom, strawberry. Learn today and my shell keeps growing!" : "Nom nom! Thanks for today. See you tomorrow!"}
        </p>
      </div>
    </section>
  );
}
