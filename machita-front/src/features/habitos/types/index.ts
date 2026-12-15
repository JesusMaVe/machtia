import type { Racha } from "@/features/progreso/types";

export type TipoHabito = "manual" | "lecciones";

export interface Habito {
  id: string;
  titulo: string;
  detalle: string;
  tipo: TipoHabito;
  meta: number;
  hecho: boolean;
  hechoA: string | null;
}

export type EstadoDia = "hecho" | "congelado" | "perdido" | "hoy";

export interface DiaSemana {
  fecha: string;
  estado: EstadoDia;
}

export interface Hoy {
  habitos: Habito[];
  racha: Racha;
  semana: DiaSemana[];
  leccionesHoy: number;
}

export type HabitoEditable = Pick<Habito, "titulo" | "detalle" | "tipo" | "meta"> & { id?: string };
