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
import { ThemeProvider } from "@/shared/context";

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
      // Theme colors
      { name: "theme-color", content: "#2db3b6" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#0a0a0a" },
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
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=DM+Sans:opsz,wght@9..40,400..700&family=Fredoka:wght@500;600;700&display=swap",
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
    <html lang="es">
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
    <ThemeProvider>
      <AuthProvider>
        <Outlet />
        <Toaster />
      </AuthProvider>
    </ThemeProvider>
  );
}

function RootError({ error }: ErrorComponentProps) {
  const err = error instanceof Error ? error : new Error(String(error));
  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>Error</h1>
      <p>{err.message || "Ocurrió un error inesperado."}</p>
      {import.meta.env.DEV && err.stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{err.stack}</code>
        </pre>
      )}
    </main>
  );
}

function NotFound() {
  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>404</h1>
      <p>La página solicitada no existe.</p>
      <Link to="/" className="underline">
        Volver al inicio
      </Link>
    </main>
  );
}
