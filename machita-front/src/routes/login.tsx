import { createFileRoute } from "@tanstack/react-router";
import { AuthPageLayout, LoginForm } from "@/features/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar Sesión - Machtia" },
      { name: "description", content: "Inicia sesión en Machtia para continuar tu aprendizaje." },
    ],
  }),
  component: Login,
});

function Login() {
  return (
    <AuthPageLayout>
      <LoginForm />
    </AuthPageLayout>
  );
}
