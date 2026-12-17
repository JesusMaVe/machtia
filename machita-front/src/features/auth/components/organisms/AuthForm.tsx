import type { FormEventHandler, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, CircleAlertIcon, LoaderCircleIcon } from "lucide-react";

interface AuthFormProps {
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  submitting: boolean;
  error?: string;
  children: ReactNode;
  switchText: string;
  switchLabel: string;
  switchTo: "/login" | "/register";
}

export function AuthForm({
  onSubmit,
  submitLabel,
  submitting,
  error,
  children,
  switchText,
  switchLabel,
  switchTo,
}: AuthFormProps) {
  return (
    // method="post" keeps credentials out of the URL if the form is ever submitted without JS
    <form method="post" noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-shell-error/8 px-4 py-3 text-sm font-medium text-shell-error ring-1 ring-shell-error/20 transition-[opacity,scale,translate] duration-200 ease-out starting:opacity-0 motion-safe:starting:-translate-y-1"
        >
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
      <div className="flex flex-col gap-4.5">{children}</div>
      <button
        type="submit"
        disabled={submitting}
        className="grid h-13 cursor-pointer place-items-center rounded-2xl bg-shell-ink text-[17px] font-semibold text-white shadow-raised outline-offset-4 transition-[scale,translate,box-shadow,opacity] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-shell-accent enabled:hover:shadow-float motion-safe:enabled:active:scale-[0.98] motion-safe:enabled:active:duration-75 disabled:cursor-default disabled:opacity-80"
      >
        {/* Both labels share one grid cell so the button never changes width; blur bridges the swap */}
        <span
          aria-hidden={submitting}
          className={cn(
            "col-start-1 row-start-1 flex items-center gap-2 transition-[opacity,filter] duration-200",
            submitting && "opacity-0 blur-[2px]"
          )}
        >
          {submitLabel}
          <ArrowRightIcon aria-hidden="true" className="size-5" />
        </span>
        <span
          aria-hidden={!submitting}
          className={cn(
            "col-start-1 row-start-1 flex items-center gap-2 transition-[opacity,filter] duration-200",
            !submitting && "opacity-0 blur-[2px]"
          )}
        >
          <LoaderCircleIcon aria-hidden="true" className="size-4.5 motion-safe:animate-spin" />
          One moment…
        </span>
      </button>
      <p className="text-center text-[15px] leading-5.25 text-shell-muted">
        {switchText}{" "}
        <Link to={switchTo} viewTransition className="rounded font-semibold text-shell-accent no-underline outline-offset-2 transition-opacity duration-150 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-shell-accent">
          {switchLabel}
        </Link>
      </p>
    </form>
  );
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
