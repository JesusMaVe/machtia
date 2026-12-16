import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/features/auth";

// Auth state lives in an httpOnly cookie, so this decides on the client.
export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
});

function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  return <Navigate to={isAuthenticated ? "/aprende" : "/login"} replace />;
}
