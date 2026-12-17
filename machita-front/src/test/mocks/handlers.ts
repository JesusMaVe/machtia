import { http, HttpResponse } from "msw";
import {
  mockUser,
  mockLoginResponse,
  mockRegisterResponse,
  mockLecciones,
  mockLeccion,
  mockNiveles,
  mockNivel,
  mockRacha,
  mockHoy,
  mockTarjetaPalabra,
} from "./data";

// Tests usan variable de entorno o fallback
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const handlers = [
  // Auth endpoints
  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as any;

    // Validate registration data
    if (!body.email || !body.email.includes("@")) {
      return HttpResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    if (!body.nombre || body.nombre.trim().length === 0) {
      return HttpResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (!body.password || body.password.length < 6) {
      return HttpResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    return HttpResponse.json(mockRegisterResponse, { status: 201 });
  }),

  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as any;
    if (body.email === "test@example.com" && body.password === "password123") {
      return HttpResponse.json(mockLoginResponse);
    }
    // Use 400 for invalid credentials (not 401 which triggers session expired message)
    // Same shape as the backend: { status, message }
    return HttpResponse.json({ status: "error", message: "Invalid credentials" }, { status: 400 });
  }),

  http.post(`${API_BASE_URL}/auth/logout`, () => {
    return HttpResponse.json({ message: "Logged out successfully" });
  }),

  http.get(`${API_BASE_URL}/auth/me/`, ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Validate token value - "invalid-token" should fail
    const token = authHeader.replace("Bearer ", "");
    if (token === "invalid-token") {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return HttpResponse.json({ status: "success", user: mockUser });
  }),

  http.put(`${API_BASE_URL}/auth/me/update/`, async ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json()) as any;
    return HttpResponse.json({ status: "success", user: { ...mockUser, ...body } });
  }),

  // Lecciones endpoints
  http.get(`${API_BASE_URL}/lecciones/`, ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const dificultad = url.searchParams.get("dificultad");
    const tema = url.searchParams.get("tema");

    let filteredLecciones = mockLecciones;

    if (dificultad) {
      filteredLecciones = filteredLecciones.filter((l) => l.dificultad === dificultad);
    }

    if (tema) {
      filteredLecciones = filteredLecciones.filter((l) => l.tema === tema);
    }

    return HttpResponse.json(filteredLecciones);
  }),

  // IMPORTANT: /siguiente/ must come BEFORE /:id/ to prevent route matching issues
  http.get(`${API_BASE_URL}/lecciones/siguiente/`, ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return HttpResponse.json(mockLeccion);
  }),

  http.get(`${API_BASE_URL}/lecciones/:id/`, ({ request, params }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const leccion = mockLecciones.find((l) => l.id === id);
    if (!leccion) {
      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }
    return HttpResponse.json(leccion);
  }),

  http.post(`${API_BASE_URL}/lecciones/:id/completar/`, ({ request, params }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    // Validate id is a valid string
    if (!id || id === "invalid") {
      return HttpResponse.json({ error: "Invalid lesson id" }, { status: 400 });
    }

    return HttpResponse.json({
      exito: true,
      mensaje: "Lección completada",
      nivelCompletado: false,
    });
  }),

  // Niveles endpoints
  http.get(`${API_BASE_URL}/niveles/`, ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return HttpResponse.json(mockNiveles);
  }),

  // IMPORTANT: /siguiente/ must come BEFORE /:id/ to prevent route matching issues
  http.get(`${API_BASE_URL}/niveles/siguiente/`, ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return HttpResponse.json(mockNivel);
  }),

  http.get(`${API_BASE_URL}/niveles/:id/lecciones/`, ({ request, params }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const lecciones = mockLecciones.slice(0, 2);

    // Return correct structure: { nivel, lecciones, total_lecciones }
    return HttpResponse.json({
      nivel: mockNivel,
      lecciones: lecciones,
      total_lecciones: lecciones.length,
    });
  }),

  http.get(`${API_BASE_URL}/niveles/:id/`, ({ request, params }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const nivel = mockNiveles.find((n) => n.id === id);
    if (!nivel) {
      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }
    return HttpResponse.json(nivel);
  }),

  http.post(`${API_BASE_URL}/niveles/:id/completar/`, ({ request, params }) => {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    // Validate id is valid (not "invalid" string)
    if (!id || id === "invalid") {
      return HttpResponse.json({ error: "Invalid nivel id" }, { status: 400 });
    }

    return HttpResponse.json({
      mensaje: "Nivel completado",
      nivelSiguiente: 2,
    });
  }),

  // Progreso endpoints
  http.get(`${API_BASE_URL}/progreso/hoy/`, () => HttpResponse.json(mockHoy)),

  http.post(`${API_BASE_URL}/progreso/habitos/:id/marcar/`, async ({ params, request }) => {
    const { hecho } = (await request.json()) as { hecho: boolean };
    const habito = mockHoy.habitos.find((h) => h.id === params.id);
    if (!habito) return HttpResponse.json({ error: "Habit not found." }, { status: 404 });
    if (habito.tipo !== "manual") {
      return HttpResponse.json({ error: "This habit completes itself when you finish lessons." }, { status: 400 });
    }
    return HttpResponse.json({
      ...mockHoy,
      habitos: mockHoy.habitos.map((h) => (h.id === params.id ? { ...h, hecho, hechoA: hecho ? new Date().toISOString() : null } : h)),
    });
  }),

  http.put(`${API_BASE_URL}/progreso/habitos/`, async ({ request }) => {
    const { habitos } = (await request.json()) as { habitos: { id?: string; titulo: string; detalle: string; tipo: "manual" | "lecciones"; meta: number }[] };
    if (!habitos.length || habitos.some((h) => !h.titulo.trim())) {
      return HttpResponse.json({ error: "Every habit needs a name." }, { status: 400 });
    }
    return HttpResponse.json({
      ...mockHoy,
      habitos: habitos.map((h, i) => ({ ...h, id: h.id ?? `nuevo-${i}`, hecho: false, hechoA: null })),
    });
  }),

  // Dictionary endpoint
  http.get(`${API_BASE_URL}/diccionario/:palabra/`, ({ params }) => {
    const palabra = decodeURIComponent(String(params.palabra));
    if (!/^[a-z][a-z'-]{0,39}$/.test(palabra.trim().toLowerCase())) {
      return HttpResponse.json({ status: "error", message: "Solo se pueden buscar palabras sueltas en inglés" }, { status: 400 });
    }
    if (palabra === "latte") {
      return HttpResponse.json({ status: "error", message: "El diccionario no está disponible, intenta de nuevo" }, { status: 503 });
    }
    if (palabra !== "coffee") {
      return HttpResponse.json({ status: "error", message: "Esa palabra no está en el diccionario" }, { status: 404 });
    }
    return HttpResponse.json(mockTarjetaPalabra);
  }),
];
