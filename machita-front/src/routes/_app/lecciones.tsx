import { useMemo } from "react";
import { useAuth } from "@/features/auth";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { leccionesApi, LeccionesGrid, type Tema } from "@/features/lecciones";
import { LeccionesFilter } from "@/features/lecciones/components/molecules/LeccionesFilter";
import { PageHeader } from "@/shared/components/molecules";
import { LoadingButton } from "@/shared/components/atoms";
import { DIFICULTADES, type Dificultad } from "@/shared/constants";

type LeccionesSearch = { dificultad?: Dificultad; tema?: Tema };

const dificultadesValidas = Object.values(DIFICULTADES) as string[];

export const Route = createFileRoute("/_app/lecciones")({
  validateSearch: (search: Record<string, unknown>): LeccionesSearch => ({
    dificultad: dificultadesValidas.includes(search.dificultad as string)
      ? (search.dificultad as Dificultad)
      : undefined,
    tema: typeof search.tema === "string" && search.tema ? search.tema : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Lecciones de Náhuatl - Machtia" },
      { name: "description", content: "Explora todas las lecciones disponibles de Náhuatl" },
    ],
  }),
  loader: async () => ({ lecciones: await leccionesApi.list() }),
  pendingComponent: () => (
    <div className="min-h-screen bg-cream dark:bg-[#0a0a0a] flex items-center justify-center">
      <LoadingButton isLoading={true} disabled>
        Cargando lecciones...
      </LoadingButton>
    </div>
  ),
  component: LeccionesPage,
});

function LeccionesPage() {
  const { user } = useAuth();
  const { lecciones: todasLecciones } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const dificultadFiltro: Dificultad | "todas" = search.dificultad ?? "todas";
  const temaFiltro: Tema | "todos" = search.tema ?? "todos";

  const setDificultadFiltro = (dificultad: Dificultad | "todas") => {
    navigate({
      search: (prev) => ({ ...prev, dificultad: dificultad === "todas" ? undefined : dificultad }),
      replace: true,
    });
  };

  const setTemaFiltro = (tema: Tema | "todos") => {
    navigate({
      search: (prev) => ({ ...prev, tema: tema === "todos" ? undefined : tema }),
      replace: true,
    });
  };

  // Filtrar lecciones LOCALMENTE (sin llamadas al backend)
  const leccionesFiltradas = useMemo(() => {
    return todasLecciones.filter((leccion) => {
      const cumpleDificultad =
        dificultadFiltro === "todas" || leccion.dificultad === dificultadFiltro;
      const cumpleTema = temaFiltro === "todos" || leccion.tema === temaFiltro;
      return cumpleDificultad && cumpleTema;
    });
  }, [todasLecciones, dificultadFiltro, temaFiltro]);

  // Temas disponibles calculados de todas las lecciones
  const temasDisponibles = useMemo(() => {
    const temas = new Set<string>();
    todasLecciones.forEach((leccion) => {
      if (leccion.tema) {
        temas.add(leccion.tema);
      }
    });
    return Array.from(temas).sort();
  }, [todasLecciones]);

  const limpiarFiltros = () => {
    navigate({ search: {}, replace: true });
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-cream dark:bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <PageHeader
            title="Catálogo de Lecciones"
            description="Explora todas las lecciones disponibles y filtra por dificultad o tema"
          />

          <div className="mt-4 flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
            <span>
              Lecciones completadas:{" "}
              <span className="font-semibold text-[#76b57b] dark:text-purple-400">
                {user.leccionesCompletadas.length}
              </span>
            </span>
            <span className="text-gray-400">•</span>
            <span>
              Total de lecciones:{" "}
              <span className="font-semibold text-obsidiana dark:text-white">
                {todasLecciones.length}
              </span>
            </span>
          </div>
        </div>

        <div className="mb-6">
          <LeccionesFilter
            dificultad={dificultadFiltro}
            tema={temaFiltro}
            temasDisponibles={temasDisponibles}
            onDificultadChange={setDificultadFiltro}
            onTemaChange={setTemaFiltro}
            onLimpiar={limpiarFiltros}
          />
        </div>

        {leccionesFiltradas.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 max-w-md mx-auto">
              <p className="text-blue-700 dark:text-blue-300 font-medium">
                No se encontraron lecciones con los filtros seleccionados
              </p>
              <button
                onClick={limpiarFiltros}
                className="mt-4 text-sm text-blue-700 dark:text-blue-300 underline"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        ) : (
          <LeccionesGrid lecciones={leccionesFiltradas} />
        )}
      </div>
    </div>
  );
}
