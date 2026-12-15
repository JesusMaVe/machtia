import type { EstadoRacha } from "@/shared/constants";
import type { ShellThemeId } from "@/features/snail/shellThemes";
import type { DecorId } from "@/features/snail/terrarium";

export interface Logro {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  requisito: string;
  desbloqueado: boolean;
  fechaDesbloqueo?: string;
}

export interface Racha {
  diasActuales: number;
  diasMaximos: number;
  estado: EstadoRacha;
  ultimaActividad: string;
  proximaExpiracion?: string; // Fecha/hora en que expira la racha
  /** Cada uno cubre un día sin aprender; se gana uno cada 7 días de racha */
  congeladores: number;
  /** Lo calcula el servidor (apps/progreso/caparazon.py) */
  caparazon: {
    actual: ShellThemeId;
    siguiente: ShellThemeId | null;
    diasParaSiguiente: number | null;
    progreso: number; // 0..1 hacia el siguiente caparazón
    diasCrecimiento: number;
  };
  decoraciones: { id: DecorId; desdeDia: number; desbloqueada: boolean }[];
}

export interface Estadisticas {
  leccionesCompletadas: number;
  totalLecciones: number;
  tominsAcumulados: number;
  tominsGastados: number;
  horasEstudio: number;
  palabrasAprendidas: number;
  nivel: string;
  progreso: number; // 0-100
}

export interface DiaActividad {
  fecha: string;
  leccionesCompletadas: number;
  tominsGanados: number;
  tiempoEstudio: number; // minutos
}

export interface PeriodoActividad {
  dias: number;
  fechaInicio: string;
  fechaFin: string;
}

export interface PromedioActividad {
  lecciones: number;
  tomins: number;
  tiempo: number; // minutos
}

export interface ActividadUsuario {
  periodo: PeriodoActividad;
  actividad: {
    totalLecciones: number;
    totalTomins: number;
    totalTiempo: number;
    diasConActividad: number;
    historial: DiaActividad[];
  };
  promedio: PromedioActividad;
}
