import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { toast } from "sonner";
import type { Leccion } from "@/features/lecciones";
import { habitosApi } from "../api/habitosApi";
import type { Hoy, HabitoEditable } from "../types";
import { HabitsCard, mensajeDeError } from "./HabitsCard";
import { TodayHero } from "./TodayHero";
import { SnowflakeIcon } from "./WeekStrip";

interface TodayPageProps {
  hoyInicial: Hoy;
  nombre: string;
  proximaLeccion: Leccion | null;
}

export function TodayPage({ hoyInicial, nombre, proximaLeccion }: TodayPageProps) {
  const [hoy, setHoy] = useState(hoyInicial);
  const ultimaPeticion = useRef(0);
  const { racha, habitos, semana } = hoy;
  const pendientes = habitos.filter((h) => !h.hecho).length;
  const pendientesAntes = useRef(pendientes);

  // One short tap, only on the transition to "all done", in step with the week dot filling
  useEffect(() => {
    if (pendientesAntes.current > 0 && pendientes === 0) navigator.vibrate?.(12);
    pendientesAntes.current = pendientes;
  }, [pendientes]);

  const marcar = async (id: string, hecho: boolean) => {
    const conHabito = (valor: boolean) => (prev: Hoy) => ({
      ...prev,
      habitos: prev.habitos.map((h) => (h.id === id ? { ...h, hecho: valor } : h)),
    });
    const peticion = ++ultimaPeticion.current;
    setHoy(conHabito(hecho));
    try {
      const respuesta = await habitosApi.marcar(id, hecho);
      // An older reply that lands late would undo newer optimistic toggles
      if (peticion === ultimaPeticion.current) setHoy(respuesta);
    } catch (e) {
      setHoy(conHabito(!hecho));
      toast.error(mensajeDeError(e));
    }
  };

  const guardar = async (lista: HabitoEditable[]) => {
    setHoy(await habitosApi.guardar(lista));
  };

  const fecha = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  return (
    <div className="min-h-full p-4 text-shell-ink sm:p-6 lg:p-8">
      <p className="px-1 pb-5 text-[15px] leading-5 text-shell-muted">
        {fecha} · {saludo()}, {nombre}
      </p>

      <div className="flex flex-col gap-5 lg:flex-row">
        <TodayHero nombre={nombre} racha={racha} pendientes={pendientes} />

        <div className="flex flex-col gap-5 lg:w-100 lg:shrink-0">
          <HabitsCard
            habitos={habitos}
            semana={semana}
            proximaLeccion={proximaLeccion?.titulo ?? null}
            onMarcar={marcar}
            onGuardar={guardar}
          />

          <div className="flex items-start gap-3.5 rounded-3xl bg-shell-fill p-5 shadow-card ring-1 ring-shell-hairline">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-shell-bg text-shell-accent">
              <SnowflakeIcon className="size-4.5" />
            </span>
            <div>
              <p className="text-[15px] leading-5 font-semibold text-shell-ink">
                {racha.congeladores} streak {racha.congeladores === 1 ? "freeze" : "freezes"}
              </p>
              <p className="mt-1 text-[13px] leading-4.5 text-shell-muted">
                You earn one every 7 days in a row. Miss a day and it keeps your shell safe.
              </p>
            </div>
          </div>

          {proximaLeccion ? (
            <Link
              to="/leccion/$leccionId"
              params={{ leccionId: String(proximaLeccion.id) }}
              className="group mt-auto flex items-center justify-between gap-4 rounded-3xl bg-shell-ink px-6 py-5 no-underline shadow-raised outline-offset-4 transition-[scale,translate,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-shell-accent hover:shadow-float motion-safe:active:scale-[0.98] motion-safe:active:duration-100"
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-xl leading-7 font-semibold tracking-[-0.015em] text-white">Start lesson</span>
                <span className="truncate text-sm leading-5 text-shell-surface">{proximaLeccion.titulo}</span>
              </span>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5">
                <ArrowRightIcon aria-hidden="true" className="size-5 text-white" />
              </span>
            </Link>
          ) : (
            <p className="mt-auto rounded-3xl px-6 py-5 text-shell-muted ring-1 ring-shell-hairline">
              <span className="block text-xl leading-7 font-semibold tracking-[-0.015em]">All lessons done</span>
              <span className="text-sm leading-5">New lessons are on their way.</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? "Good morning" : hora < 19 ? "Good afternoon" : "Good evening";
}
