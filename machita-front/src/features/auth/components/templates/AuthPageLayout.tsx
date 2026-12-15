import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

const SHELLS = ["Spiral", "Air 7", "Ice 21", "Fire 50", "Galactic 100"];

interface AuthPageLayoutProps {
  pitch: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthPageLayout({ pitch, title, subtitle, children }: AuthPageLayoutProps) {
  return (
    <div className="font-body flex min-h-screen flex-col gap-6 bg-shell-bg p-4 sm:p-6 lg:flex-row">
      <section className="relative flex min-h-56 flex-col justify-between overflow-clip rounded-[28px] bg-shell-ink p-6 sm:p-10 lg:min-h-0 lg:flex-[1.1]">
        <Link
          to="/"
          className="relative z-10 flex w-fit items-center gap-2.5 rounded-lg no-underline outline-offset-4 focus-visible:outline-2 focus-visible:outline-shell-bg"
        >
          <Logo />
          <span className="font-display text-[28px] leading-8 font-bold tracking-[-0.01em] text-shell-bg">shellingo</span>
        </Link>

        <img
          src="/images/terrarium-hero.png"
          alt=""
          className="pointer-events-none absolute top-10 -right-8 hidden w-[min(520px,60%)] lg:block"
        />

        <div className="relative z-10 mt-6 flex max-w-130 flex-col gap-5">
          <p className="font-display text-3xl font-bold tracking-[-0.02em] text-shell-bg sm:text-[52px] sm:leading-[58px]">
            {pitch}
          </p>
          <ol aria-label="Shells you can earn" className="hidden flex-wrap items-center gap-2 sm:flex">
            {SHELLS.map((shell, i) => (
              <li key={shell} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="text-sm text-shell-surface">→</span>}
                <span
                  className={
                    i === 0
                      ? "rounded-full bg-shell-bg px-3 py-1.5 font-display text-sm font-semibold text-shell-ink"
                      : "rounded-full border-2 border-shell-surface px-3 py-1 font-display text-sm font-semibold text-shell-surface"
                  }
                >
                  {shell}
                </span>
              </li>
            ))}
          </ol>
          <p className="hidden max-w-100 text-[15px] leading-5.25 text-shell-surface sm:block">
            Keep your streak and your snail earns a new shell. Miss a day? A streak freeze has your back.
          </p>
        </div>
      </section>

      <main className="flex flex-col justify-center px-2 py-6 sm:px-10 lg:w-130 lg:shrink-0 lg:px-14">
        <div className="mb-7 flex flex-col gap-2">
          <h1 className="font-display text-[40px] leading-[46px] font-bold tracking-[-0.02em] text-shell-ink">{title}</h1>
          <p className="text-base leading-5.5 text-shell-muted">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}

function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="19" r="17" fill="#4A6FA5" stroke="#DBE9EE" strokeWidth="3" />
      <path
        d="M19 19 m0 -3 a3 3 0 1 1 -3 3 a6 6 0 0 1 6 -6 a9 9 0 0 1 9 9"
        fill="none"
        stroke="#DBE9EE"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
