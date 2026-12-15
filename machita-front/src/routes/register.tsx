import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AuthPageLayout, RegisterForm, useAuth } from "@/features/auth";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your account - Shellingo" },
      { name: "description", content: "Create a Shellingo account and meet your snail." },
    ],
  }),
  // Auth state lives in an httpOnly cookie, so these render on the client like /_app
  ssr: false,
  component: Register,
});

function Register() {
  const { isAuthenticated, isLoading } = useAuth();
  if (!isLoading && isAuthenticated) return <Navigate to="/aprende" />;
  return (
    <AuthPageLayout
      pitch="Every day you learn, your snail's shell grows a ring."
      title="Meet your snail"
      subtitle="Make an account and your snail moves into its terrarium today."
    >
      <RegisterForm />
    </AuthPageLayout>
  );
}
