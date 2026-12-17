import { useRef, useState } from "react";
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
    <div className="min-h-full p-4 text-shell-ink sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-6">
        <p className="text-base leading-5.5 text-shell-muted">
          {fecha} · {saludo()}, {nombre}
        </p>
        <p className="flex items-center gap-2 rounded-full border-2 border-shell-ink bg-shell-bg px-4 py-2 font-display font-semibold text-shell-ink">
          <SpiralIcon />
          {racha.diasActuales}-day streak
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <TodayHero nombre={nombre} racha={racha} pendientes={pendientes} />

        <div className="flex flex-col gap-6 lg:w-100 lg:shrink-0">
          <HabitsCard
            habitos={habitos}
            semana={semana}
            proximaLeccion={proximaLeccion?.titulo ?? null}
            onMarcar={marcar}
            onGuardar={guardar}
          />

          <div className="-rotate-2 self-start rounded-2xl border-2 border-shell-ink bg-shell-surface p-4.5 shadow-[4px_4px_0_#166088]">
            <p className="flex items-center gap-2 font-display text-base leading-5 font-semibold text-shell-ink">
              <SnowflakeIcon className="size-5.5 text-shell-ink" />
              {racha.congeladores} streak {racha.congeladores === 1 ? "freeze" : "freezes"}
            </p>
            <p className="mt-2.5 max-w-60 text-[13px] leading-4.5 text-shell-ink">
              You earn one every 7 days in a row. Miss a day and it keeps your shell safe.
            </p>
          </div>

          {proximaLeccion ? (
            <Link
              to="/leccion/$leccionId"
              params={{ leccionId: String(proximaLeccion.id) }}
              className="mt-auto flex items-center justify-between rounded-[28px] border-[3px] border-shell-ink bg-shell-accent px-6.5 py-5.5 no-underline shadow-[0_6px_0_#166088] outline-offset-4 focus-visible:outline-2 focus-visible:outline-shell-ink"
            >
              <span className="flex flex-col">
                <span className="font-display text-[22px] leading-7 font-bold text-shell-bg">Start lesson</span>
                <span className="text-sm leading-5 text-shell-bg">{proximaLeccion.titulo}</span>
              </span>
              <span className="grid size-13 place-items-center rounded-full bg-shell-bg">
                <ArrowRightIcon aria-hidden="true" className="size-6 text-shell-ink" />
              </span>
            </Link>
          ) : (
            <p className="mt-auto rounded-[28px] border-[3px] border-dashed border-shell-muted px-6.5 py-5.5 text-shell-muted">
              <span className="block font-display text-[22px] leading-7 font-bold">All lessons done</span>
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

function SpiralIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5">
      <path
        d="M12 12a2 2 0 1 1 2-2 4 4 0 1 1-4-4 6 6 0 1 1-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
