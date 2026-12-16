import type { ShellThemeId } from "@/features/snail/shellThemes";
import type { DecorId } from "@/features/snail/terrarium";

export interface Racha {
  diasActuales: number;
  diasMaximos: number;
  estado: "nueva" | "activa" | "en_riesgo" | "perdida";
  ultimaActividad: string;
  proximaExpiracion?: string;
  /** Each one covers a missed day; one is earned every 7 streak days */
  congeladores: number;
  /** Computed by the server (apps/progreso/caparazon.py) */
  caparazon: {
    actual: ShellThemeId;
    siguiente: ShellThemeId | null;
    diasParaSiguiente: number | null;
    progreso: number;
    diasCrecimiento: number;
  };
  decoraciones: { id: DecorId; desdeDia: number; desbloqueada: boolean }[];
}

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
