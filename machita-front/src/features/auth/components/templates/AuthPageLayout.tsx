import type { ReactNode } from "react";
import { Logo } from "@/shared/components/brand/Logo";

const SHELLS = ["Spiral", "Air 7", "Ice 21", "Fire 50", "Galactic 100"];

interface AuthPageLayoutProps {
  pitch: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthPageLayout({ pitch, title, subtitle, children }: AuthPageLayoutProps) {
  return (
    <div className="font-body flex min-h-screen flex-col gap-6 bg-shell-bg p-3 sm:p-4 lg:flex-row">
      <section className="relative flex min-h-56 flex-col justify-between overflow-clip rounded-[32px] bg-shell-ink bg-[radial-gradient(120%_80%_at_0%_0%,rgb(74_111_165/0.55),transparent_60%)] p-6 shadow-float sm:p-10 lg:min-h-0 lg:flex-[1.1]">
        <Logo tone="light" />

        <img
          src="/images/terrarium-hero.png"
          alt=""
          className="pointer-events-none absolute top-10 -right-8 hidden w-[min(520px,60%)] lg:block"
        />

        <div className="relative z-10 mt-6 flex max-w-130 flex-col gap-5">
          <p className="text-3xl leading-[1.1] font-bold tracking-[-0.025em] text-balance text-white sm:text-5xl sm:leading-[1.05]">
            {pitch}
          </p>
          <ol aria-label="Shells you can earn" className="hidden flex-wrap items-center gap-1.5 sm:flex">
            {SHELLS.map((shell, i) => (
              <li
                key={shell}
                // One-time entrance; uneven gaps read as organic rather than mechanical
                style={{ animationDelay: `${[0, 60, 110, 150, 185][i]}ms` }}
                className="flex items-center gap-1.5 motion-safe:animate-[shell-in_400ms_var(--ease-out)_both]"
              >
                {i > 0 && <span aria-hidden="true" className="text-xs text-shell-surface/60">›</span>}
                <span
                  className={
                    i === 0
                      ? "rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-shell-ink"
                      : "rounded-full bg-white/10 px-3 py-1 text-[13px] font-medium text-shell-surface ring-1 ring-white/15 backdrop-blur-md"
                  }
                >
                  {shell}
                </span>
              </li>
            ))}
          </ol>
          <p className="hidden max-w-100 text-[15px] leading-5.25 text-shell-surface/90 sm:block">
            Keep your streak and your snail earns a new shell. Miss a day? A streak freeze has your back.
          </p>
        </div>
      </section>

      <main className="flex flex-col justify-center px-3 py-6 sm:px-10 lg:w-130 lg:shrink-0 lg:px-14">
        <div className="mb-7 flex flex-col gap-2">
          <h1 className="text-[34px] leading-10 font-bold tracking-[-0.025em] text-shell-ink">{title}</h1>
          <p className="text-[17px] leading-6 text-shell-muted">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
