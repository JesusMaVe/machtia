import type { FormEventHandler, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, CircleAlertIcon } from "lucide-react";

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
        <p role="alert" className="flex items-start gap-2 rounded-2xl border-2 border-shell-error bg-white px-4 py-3 text-sm font-medium text-shell-error">
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
      <div className="flex flex-col gap-4.5">{children}</div>
      <button
        type="submit"
        disabled={submitting}
        className="flex h-15 items-center justify-center gap-2.5 rounded-2xl bg-shell-ink font-display text-xl font-bold text-shell-bg shadow-[0_5px_0_#0e4566] outline-offset-4 transition-transform focus-visible:outline-3 focus-visible:outline-shell-accent active:translate-y-1 active:shadow-[0_1px_0_#0e4566] disabled:opacity-70"
      >
        {submitting ? "One moment…" : submitLabel}
        {!submitting && <ArrowRightIcon aria-hidden="true" className="size-5.5" />}
      </button>
      <p className="text-center text-[15px] leading-5.25 text-shell-muted">
        {switchText}{" "}
        <Link to={switchTo} className="font-semibold text-shell-ink underline underline-offset-2">
          {switchLabel}
        </Link>
      </p>
    </form>
  );
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
