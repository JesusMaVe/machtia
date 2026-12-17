import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { PASSWORD_MIN, passwordCheck, registerSchema, type RegisterFormData } from "../../utils/validations";
import { useAuth } from "../../context/AuthContext";
import { PasswordField, TextField } from "../molecules/AuthFields";
import { AuthForm, errorMessage } from "./AuthForm";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nombre: "", email: "", password: "", confirmPassword: "" },
  });
  const password = useWatch({ control, name: "password" });

  const onSubmit = handleSubmit(async ({ nombre, email, password }) => {
    try {
      await register({ nombre, email, password });
      navigate({ to: "/aprende" });
    } catch (error) {
      setError("root", { message: errorMessage(error, "We couldn't create your account. Try again.") });
    }
  });

  return (
    <AuthForm
      onSubmit={onSubmit}
      submitLabel="Create my snail"
      submitting={isSubmitting}
      error={errors.root?.message}
      switchText="Already have a snail?"
      switchLabel="Log in"
      switchTo="/login"
    >
      <Controller
        control={control}
        name="nombre"
        render={({ field }) => (
          <TextField
            label="Your name"
            autoComplete="given-name"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.nombre?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <PasswordField
            label="Password"
            autoComplete="new-password"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.password?.message}
            hint={<PasswordHint password={password} />}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field }) => (
          <PasswordField
            label="Repeat password"
            autoComplete="new-password"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.confirmPassword?.message}
          />
        )}
      />
    </AuthForm>
  );
}

function PasswordHint({ password }: { password: string }) {
  const { length, longEnough, mixedEnough } = passwordCheck(password);
  const filled = Math.min(3, Math.floor((Math.min(length, PASSWORD_MIN) / PASSWORD_MIN) * 2) + (longEnough && mixedEnough ? 1 : 0));
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex w-30 gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("h-1 grow rounded-full transition-colors duration-300 ease-out", i < filled ? "bg-shell-accent" : "bg-shell-surface")} />
        ))}
      </span>
      {longEnough
        ? mixedEnough
          ? "Strong enough"
          : "Mix in 3 of: A–Z, a–z, 0–9, symbols"
        : `${Math.min(length, PASSWORD_MIN)} of ${PASSWORD_MIN} characters`}
    </span>
  );
}
