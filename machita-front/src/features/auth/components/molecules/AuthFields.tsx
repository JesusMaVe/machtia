import type { ComponentProps, ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { EyeIcon, EyeOffIcon, CircleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: ReactNode;
  disabled?: boolean;
}

const box =
  "h-13 w-full rounded-2xl bg-white px-4 text-[17px] text-shell-ink shadow-[0_1px_2px_rgb(22_96_136/0.06)] ring-1 ring-shell-hairline outline-none transition-shadow duration-150 placeholder:text-shell-muted/60";
const boxFocus = "focus:ring-2 focus:ring-shell-accent";
const boxInvalid = "ring-shell-error/60 focus:ring-shell-error";

export function TextField({
  label,
  name,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  ...input
}: FieldProps & Pick<ComponentProps<"input">, "type" | "autoComplete" | "placeholder">) {
  return (
    <Field name={name} invalid={error ? true : undefined} disabled={disabled} className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Input
        {...input}
        value={value}
        onValueChange={(v) => onChange(v)}
        onBlur={onBlur}
        className={cn(box, boxFocus, error && boxInvalid)}
      />
      <ErrorText error={error} />
    </Field>
  );
}

export function PasswordField({
  label,
  name,
  value,
  onChange,
  onBlur,
  error,
  hint,
  disabled,
  autoComplete,
}: FieldProps & { autoComplete: "current-password" | "new-password" }) {
  return (
    <Field name={name} invalid={error ? true : undefined} disabled={disabled} className="flex flex-col gap-2">
      <Label>{label}</Label>
      <PasswordInput
        autoComplete={autoComplete}
        value={value}
        onValueChange={(v) => onChange(v)}
        className={cn(
          box,
          "flex items-center gap-2 pr-1.5 focus-within:ring-2 focus-within:ring-shell-accent",
          error && boxInvalid
        )}
      >
        <PasswordInputControl
          onBlur={onBlur}
          className="h-full min-w-0 grow bg-transparent outline-none"
        />
        <PasswordInputToggle
          aria-label={`Show ${label.toLowerCase()}`}
          className="group flex h-auto w-auto shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium text-shell-muted outline-offset-2 transition-[background-color,color] duration-150 hover:bg-shell-bg hover:text-shell-ink focus-visible:outline-2 focus-visible:outline-shell-accent"
        >
          <EyeIcon aria-hidden="true" className="size-4.5 group-data-[visible]:hidden" />
          <EyeOffIcon aria-hidden="true" className="hidden size-4.5 group-data-[visible]:block" />
          <span className="group-data-[visible]:hidden">Show</span>
          <span className="hidden group-data-[visible]:inline">Hide</span>
        </PasswordInputToggle>
      </PasswordInput>
      {hint && <FieldDescription className="text-[13px] leading-4.5 text-shell-muted">{hint}</FieldDescription>}
      <ErrorText error={error} />
    </Field>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <FieldLabel className="text-[15px] leading-5 font-medium text-shell-ink">{children}</FieldLabel>;
}

function ErrorText({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <FieldError
      match
      className="flex items-center gap-1.5 text-[13px] leading-4.5 font-medium text-shell-error transition-[opacity,scale,translate] duration-200 ease-out starting:opacity-0 motion-safe:starting:-translate-y-0.5"
    >
      <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
      {error}
    </FieldError>
  );
}
