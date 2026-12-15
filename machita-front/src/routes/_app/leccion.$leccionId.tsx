import { createFileRoute, useNavigate, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useAuth } from "@/features/auth";
import { leccionesApi, DynamicaRouter } from "@/features/lecciones";
import { useVidasModal } from "@/features/vidas";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Heart } from "lucide-react";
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
    <div className="min-h-screen bg-cream flex items-center justify-center">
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
  const navigate = useNavigate();
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const { openModal } = useVidasModal();

  // Validación de vidas en el cliente
  if (user && user.vidas === 0 && !leccion.completada) {
    return (
      <div className="min-h-screen bg-cream dark:bg-[#0a0a0a] flex items-center justify-center">
        <div className="max-w-md mx-auto p-8 bg-white dark:bg-[#1a1a1a] rounded-lg shadow-lg border-2 border-red-200 dark:border-red-900">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-full">
                <Heart className="h-12 w-12 text-red-500" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">
              ¡Te has quedado sin vidas!
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              No puedes practicar lecciones sin vidas. Espera a que se regeneren o cómpralas con
              tomins.
            </p>
            <div className="space-y-3 pt-4">
              <Button
                onClick={openModal}
                className="w-full bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white font-semibold"
              >
                <Heart className="mr-2 h-4 w-4" fill="currentColor" />
                Comprar Vidas
              </Button>
              <Button onClick={() => navigate({ to: "/aprende" })} variant="outline" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Inicio
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleComplete = async () => {
    if (leccion.completada) return;
    try {
      const resultado = await leccionesApi.complete(leccionId);
      updateUser((prevUser) => ({
        ...prevUser,
        vidas: resultado.vidasRestantes,
        tomin: prevUser.tomin + (resultado.tomins || 0),
      }));
      await router.invalidate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al procesar la lección");
    }
  };

  const handleFail = async () => {
    if (leccion.completada) return;
    try {
      const resultado = await leccionesApi.fail(leccionId);
      updateUser((prevUser) => ({ ...prevUser, vidas: resultado.vidasRestantes }));
      // Abrir modal si se quedó sin vidas
      if (resultado.vidasRestantes === 0) {
        openModal();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al procesar la lección");
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          onClick={() => navigate({ to: "/aprende" })}
          variant="ghost"
          className="mb-6 text-[#d4a574] hover:text-[#c49563] hover:bg-gradient-brown-soft"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al Inicio
        </Button>

        <DynamicaRouter leccion={leccion} onComplete={handleComplete} onFail={handleFail} />
      </div>
    </div>
  );
}

function LeccionError({ error }: ErrorComponentProps) {
  const navigate = useNavigate();
  const message = (error instanceof Error && error.message) || "Error desconocido";

  return (
    <div className="min-h-screen bg-cream dark:bg-[#0a0a0a] flex items-center justify-center">
      <div className="max-w-md mx-auto p-6 bg-white dark:bg-[#1a1a1a] rounded-lg shadow-md">
        <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-4">Error</h2>
        <p className="text-gray-700 dark:text-gray-300 mb-4">{message}</p>
        <Button
          onClick={() => navigate({ to: "/aprende" })}
          className="w-full bg-gradient-brown hover:shadow-brown text-white"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al Inicio
        </Button>
      </div>
    </div>
  );
}
