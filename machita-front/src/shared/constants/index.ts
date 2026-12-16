export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const DIFICULTADES = {
  PRINCIPIANTE: "principiante",
  INTERMEDIO: "intermedio",
  AVANZADO: "avanzado",
} as const;

export type Dificultad = (typeof DIFICULTADES)[keyof typeof DIFICULTADES];
