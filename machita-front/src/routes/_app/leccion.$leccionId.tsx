import {
  createFileRoute,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { leccionesApi, DynamicaRouter } from "@/features/lecciones";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { LoadingButton } from "@/shared/components/atoms";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/leccion/$leccionId")({
  loader: async ({ params }) => {
    const leccion = await leccionesApi.get(params.leccionId);
    if (leccion.bloqueada) {
      throw new Error("Esta lección aún está bloqueada");
    }
    return { leccion };
  },
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingButton isLoading={true} disabled>
        Cargando lección...
      </LoadingButton>
    </div>
  ),
  component: LeccionDetallePage,
  errorComponent: LeccionError,
});

function LeccionDetallePage() {
  const { leccion } = Route.useLoaderData();
  const { leccionId } = Route.useParams();
  const router = useRouter();

  const handleComplete = async () => {
    if (leccion.completada) return;
    try {
      await leccionesApi.complete(leccionId);
      await router.invalidate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al procesar la lección");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DynamicaRouter leccion={leccion} onComplete={handleComplete} />
    </div>
  );
}

function LeccionError({ error }: ErrorComponentProps) {
  const navigate = useNavigate();
  const message = (error instanceof Error && error.message) || "Error desconocido";

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow-md">
        <h2 className="mb-4 text-xl font-bold text-red-600">Error</h2>
        <p className="mb-4 text-gray-700">{message}</p>
        <Button onClick={() => navigate({ to: "/aprende" })} className="w-full">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Today
        </Button>
      </div>
    </div>
  );
}
