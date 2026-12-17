import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { AuthProvider } from "@/features/auth";
import { Toaster } from "@/components/ui/sonner";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      // Mobile-optimized viewport with safe-area support
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover",
      },
      { title: "Machtia - Aprende Náhuatl" },
      // PWA Support - iOS
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Machtia" },
      { name: "theme-color", content: "#dbe9ee" },
      // Prevent automatic detection of phone numbers and addresses
      { name: "format-detection", content: "telephone=no, address=no" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Fredoka:wght@600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  errorComponent: RootError,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <AuthProvider>
      <Outlet />
      <Toaster />
    </AuthProvider>
  );
}

function RootError({ error }: ErrorComponentProps) {
  const err = error instanceof Error ? error : new Error(String(error));
  return (
    <StatusPage title="Something went wrong" message="Your streak is safe. Try again in a moment.">
      {import.meta.env.DEV && err.stack && (
        <pre className="mt-6 max-h-64 w-full overflow-auto rounded-2xl bg-white/70 p-4 text-left text-xs text-shell-muted ring-1 ring-shell-hairline">
          <code>{err.stack}</code>
        </pre>
      )}
    </StatusPage>
  );
}

function NotFound() {
  return <StatusPage title="This page wandered off" message="Snails are slow, but not this lost. Let's get you back." />;
}

function StatusPage({ title, message, children }: { title: string; message: string; children?: React.ReactNode }) {
  return (
    <main className="font-body grid min-h-screen place-items-center bg-shell-bg p-6 text-center">
      <div className="swap-in flex max-w-md flex-col items-center">
        <h1 className="text-[34px] leading-10 font-bold text-shell-ink">{title}</h1>
        <p className="mt-2 text-[17px] leading-6 text-shell-muted">{message}</p>
        <Link
          to="/"
          className="mt-8 rounded-2xl bg-shell-ink px-6 py-3 text-[17px] font-semibold text-white no-underline shadow-raised outline-offset-4 transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-shell-accent motion-safe:active:scale-[0.97]"
        >
          Go home
        </Link>
        {children}
      </div>
    </main>
  );
}
