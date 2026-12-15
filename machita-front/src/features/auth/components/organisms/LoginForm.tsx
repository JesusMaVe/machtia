import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { loginSchema, type LoginFormData } from "../../utils/validations";
import { useAuth } from "../../context/AuthContext";
import { PasswordField, TextField } from "../molecules/AuthFields";
import { AuthForm, errorMessage } from "./AuthForm";
import { APIError } from "@/lib/api";

export function LoginForm() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await login(data);
      navigate({ to: "/aprende" });
    } catch (error) {
      const message =
        error instanceof APIError && error.status === 401
          ? "That email and password don't match."
          : errorMessage(error, "We couldn't log you in. Try again.");
      setError("root", { message });
    }
  });

  return (
    <AuthForm
      onSubmit={onSubmit}
      submitLabel="Log in"
      submitting={isSubmitting}
      error={errors.root?.message}
      switchText="New to Shellingo?"
      switchLabel="Meet your snail"
      switchTo="/register"
    >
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
            autoComplete="current-password"
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.password?.message}
          />
        )}
      />
    </AuthForm>
  );
}
