import { z } from "zod";

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Mirrors validar_password_segura in machtia/apps/autenticacion/utils.py
export const PASSWORD_MIN = 12;
const PASSWORD_MAX = 128;
const KINDS = [/[A-Z]/, /[a-z]/, /\d/, /[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/];

export function passwordCheck(password: string) {
  const kinds = KINDS.filter((re) => re.test(password)).length;
  return {
    length: password.length,
    longEnough: password.length >= PASSWORD_MIN,
    mixedEnough: kinds >= 3,
  };
}

const email = z
  .string()
  .trim()
  .min(1, "Enter your email.")
  .regex(emailRegex, "That doesn't look like an email.")
  .toLowerCase();

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    nombre: z.string().trim().min(1, "Tell us your name.").max(100, "Keep it under 100 characters."),
    email,
    password: z
      .string()
      .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
      .max(PASSWORD_MAX, `Keep it under ${PASSWORD_MAX} characters.`)
      .refine((p) => passwordCheck(p).mixedEnough, "Mix in 3 of: uppercase, lowercase, numbers, symbols."),
    confirmPassword: z.string().min(1, "Repeat your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match yet.",
    path: ["confirmPassword"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
