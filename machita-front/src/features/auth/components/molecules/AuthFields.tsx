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
  "h-14 w-full rounded-2xl border-[3px] border-shell-muted bg-shell-bg px-4.5 text-base text-shell-ink outline-none transition-colors";
const boxFocus = "focus:border-shell-ink focus:bg-white";
const boxInvalid = "border-shell-error";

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
          "flex items-center gap-2 pr-2 focus-within:border-shell-ink focus-within:bg-white",
          error && boxInvalid
        )}
      >
        <PasswordInputControl
          onBlur={onBlur}
          className="h-full min-w-0 grow bg-transparent outline-none"
        />
        <PasswordInputToggle
          aria-label={`Show ${label.toLowerCase()}`}
          className="group flex h-auto w-auto shrink-0 items-center gap-1.5 rounded-full px-3 py-2 font-display text-sm font-semibold text-shell-ink outline-offset-2 hover:bg-shell-surface focus-visible:outline-2 focus-visible:outline-shell-ink"
        >
          <EyeIcon aria-hidden="true" className="size-5 group-data-[visible]:hidden" />
          <EyeOffIcon aria-hidden="true" className="hidden size-5 group-data-[visible]:block" />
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
  return <FieldLabel className="font-display text-base leading-5 font-semibold text-shell-ink">{children}</FieldLabel>;
}

function ErrorText({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <FieldError match className="flex items-center gap-1.5 text-[13px] leading-4.5 font-medium text-shell-error">
      <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
      {error}
    </FieldError>
  );
}
