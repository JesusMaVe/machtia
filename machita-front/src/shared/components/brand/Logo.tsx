import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({
  tone = "ink",
  to = "/",
}: {
  tone?: "ink" | "light";
  to?: "/" | "/aprende";
}) {
  const light = tone === "light";
  return (
    <Link
      to={to}
      className={cn(
        "relative z-10 flex w-fit items-center gap-2.5 rounded-lg no-underline outline-offset-4 focus-visible:outline-2",
        light ? "focus-visible:outline-shell-bg" : "focus-visible:outline-shell-ink"
      )}
    >
      <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
        <circle
          cx="19"
          cy="19"
          r="17"
          fill="#4A6FA5"
          stroke={light ? "#DBE9EE" : "#166088"}
          strokeWidth="3"
        />
        <path
          d="M19 19 m0 -3 a3 3 0 1 1 -3 3 a6 6 0 0 1 6 -6 a9 9 0 0 1 9 9"
          fill="none"
          stroke="#DBE9EE"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={cn(
          "font-display text-[28px] leading-8 font-bold tracking-[-0.01em]",
          light ? "text-shell-bg" : "text-shell-ink"
        )}
      >
        shellingo
      </span>
    </Link>
  );
}
