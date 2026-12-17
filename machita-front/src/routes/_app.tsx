import { Outlet, Link, Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOutIcon, SunIcon } from "lucide-react";
import { useAuth } from "@/features/auth";
import { Logo } from "@/shared/components/brand/Logo";

// ssr: false — data depends on Django's httpOnly cookie, which only the browser sends.
export const Route = createFileRoute("/_app")({
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      // Session check is usually instant; a quiet blank page avoids a flash of text before the shell
      <div role="status" aria-busy="true" className="min-h-screen bg-shell-bg">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/" replace />;

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/" });
  };

  return (
    <div className="font-body flex min-h-screen flex-col bg-shell-bg lg:flex-row">
      <aside className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-6 lg:sticky lg:top-0 lg:h-screen lg:w-58 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:gap-10 lg:py-6 lg:pr-0">
        <Logo to="/aprende" />

        <nav aria-label="Main" className="hidden lg:block">
          <Link
            to="/aprende"
            className="flex items-center gap-3 rounded-2xl border-2 border-transparent px-4 py-3 font-display text-lg font-semibold text-shell-ink no-underline outline-offset-2 hover:bg-shell-surface focus-visible:outline-2 focus-visible:outline-shell-ink"
            activeProps={{
              className: "bg-shell-ink !text-shell-bg border-shell-ink hover:!bg-shell-ink",
            }}
          >
            <SunIcon aria-hidden="true" className="size-5.5" />
            Today
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-3">
          <p className="hidden truncate px-4 text-sm text-shell-muted lg:block">{user?.nombre}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-2xl px-4 py-2.5 font-display text-base font-semibold text-shell-ink outline-offset-2 hover:bg-shell-surface focus-visible:outline-2 focus-visible:outline-shell-ink"
          >
            <LogOutIcon aria-hidden="true" className="size-5" />
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 grow">
        <Outlet />
      </main>
    </div>
  );
}
