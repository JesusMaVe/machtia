import { fetchAPI } from "@/lib/api";
import type { TarjetaPalabra } from "../types";

export const diccionarioApi = {
  // Errors surface as APIError: 400 not a single English word, 404 unknown word, 503 dictionary down
  buscar: (palabra: string) => fetchAPI<TarjetaPalabra>(`/diccionario/${encodeURIComponent(palabra)}/`),
};
