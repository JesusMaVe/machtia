import { fetchAPI } from "@/lib/api";
import type { HabitoEditable, Hoy } from "../types";

export const habitosApi = {
  getHoy: () => fetchAPI<Hoy>("/progreso/hoy/"),

  marcar: (id: string, hecho: boolean) =>
    fetchAPI<Hoy>(`/progreso/habitos/${encodeURIComponent(id)}/marcar/`, {
      method: "POST",
      body: JSON.stringify({ hecho }),
    }),

  guardar: (habitos: HabitoEditable[]) =>
    fetchAPI<Hoy>("/progreso/habitos/", {
      method: "PUT",
      body: JSON.stringify({ habitos }),
    }),
};
