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
      <aside className="sticky top-0 z-20 flex items-center justify-between gap-4 bg-shell-bg/75 px-4 py-3 backdrop-blur-xl backdrop-saturate-150 sm:px-6 lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:gap-8 lg:border-r lg:border-shell-hairline lg:bg-white/30 lg:px-4 lg:py-6 [@media(prefers-reduced-transparency:reduce)]:bg-shell-bg [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none">
        <Logo to="/aprende" />

        <nav aria-label="Main" className="hidden lg:block">
          <Link
            to="/aprende"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium text-shell-ink no-underline outline-offset-2 transition-colors duration-150 hover:bg-shell-ink/6 focus-visible:outline-2 focus-visible:outline-shell-accent"
            activeProps={{
              className: "bg-shell-ink/8 font-semibold hover:bg-shell-ink/8",
            }}
          >
            <SunIcon aria-hidden="true" className="size-5 text-shell-accent" />
            Today
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-3">
          <p className="hidden truncate px-3 text-[13px] text-shell-muted lg:block">{user?.nombre}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[15px] font-medium text-shell-ink outline-offset-2 transition-[background-color,scale,translate] duration-150 ease-out hover:bg-shell-ink/6 focus-visible:outline-2 focus-visible:outline-shell-accent motion-safe:active:scale-[0.97]"
          >
            <LogOutIcon aria-hidden="true" className="size-4.5 text-shell-muted" />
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
