import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AuthPageLayout, LoginForm, useAuth } from "@/features/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in - Shellingo" },
      { name: "description", content: "Log in to Shellingo and keep your streak going." },
    ],
  }),
  // Auth state lives in an httpOnly cookie, so these render on the client like /_app
  ssr: false,
  component: Login,
});

function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  if (!isLoading && isAuthenticated) return <Navigate to="/aprende" />;
  return (
    <AuthPageLayout
      pitch="Learn a little every day. Your shell grows with you."
      title="Welcome back"
      subtitle="Your snail missed you. Log in to keep your streak going."
    >
      <LoginForm />
    </AuthPageLayout>
  );
}
