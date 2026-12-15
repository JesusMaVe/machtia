import type { DiaSemana } from "./types";

const ESTADOS: Record<DiaSemana["estado"], string> = {
  hecho: "learned",
  congelado: "covered by a streak freeze",
  perdido: "missed",
  hoy: "today",
};

export function etiquetaDia(dia: DiaSemana) {
  const fecha = new Date(`${dia.fecha}T00:00:00Z`);
  const inicial = fecha.toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" });
  const nombre = fecha.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return { inicial: dia.estado === "hoy" ? "Today" : inicial, descripcion: `${nombre}: ${ESTADOS[dia.estado]}` };
}

export function horaHecho(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
