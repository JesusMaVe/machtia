import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/features/auth";
import { leccionesApi, type Leccion } from "@/features/lecciones";
import { habitosApi, TodayPage } from "@/features/habitos";
import { LoadingButton } from "@/shared/components/atoms";

export const Route = createFileRoute("/_app/aprende")({
  head: () => ({
    meta: [{ title: "Today - Shellingo" }],
  }),
  loader: async () => {
    const [hoy, lecciones] = await Promise.all([
      habitosApi.getHoy(),
      leccionesApi.list().catch((): Leccion[] => []),
    ]);
    const proximaLeccion = lecciones.find((l) => !l.completada && !l.bloqueada) ?? null;
    return { hoy, proximaLeccion };
  },
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingButton isLoading={true} disabled>
        Loading...
      </LoadingButton>
    </div>
  ),
  component: TodayRoute,
});

function TodayRoute() {
  const { hoy, proximaLeccion } = Route.useLoaderData();
  const { user } = useAuth();
  const nombre = user?.nombre?.split(" ")[0] ?? "friend";
  return <TodayPage hoyInicial={hoy} nombre={nombre} proximaLeccion={proximaLeccion} />;
}
