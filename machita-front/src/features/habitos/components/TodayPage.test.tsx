import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { server } from "@/test/setup";
import { mockHoy } from "@/test/mocks/data";
import { TodayPage } from "./TodayPage";

vi.mock("@/features/snail/SnailScene", () => ({
  SnailScene: () => <div data-testid="snail-scene" />,
}));

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

function renderToday() {
  const rootRoute = createRootRoute();
  const route = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <TodayPage hoyInicial={mockHoy} nombre="Ana" proximaLeccion={null} />,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([route]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router} />);
}

describe("TodayPage", () => {
  it("shows habits, pending count and the week", async () => {
    renderToday();
    expect(await screen.findByRole("heading", { name: /2 habits to go/ })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Learn 5 new words" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Listen for 10 minutes" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Finish 1 lesson" })).toHaveAttribute("aria-readonly", "true");
    const semana = screen.getByRole("list", { name: "Last 7 days" });
    expect(within(semana).getByLabelText(/Friday: covered by a streak freeze/)).toBeInTheDocument();
    expect(within(semana).getByLabelText(/Tuesday: today/)).toBeInTheDocument();
  });

  it("checks a habit with Space and keeps the server's answer", async () => {
    const user = userEvent.setup();
    renderToday();
    const listen = await screen.findByRole("checkbox", { name: "Listen for 10 minutes" });
    listen.focus();
    await user.keyboard(" ");
    await waitFor(() => expect(listen).toBeChecked());
    expect(screen.getByRole("heading", { name: /1 habit to go/ })).toBeInTheDocument();
  });

  it("rolls back a check the server refuses", async () => {
    server.use(
      http.post(`${API}/progreso/habitos/:id/marcar/`, () =>
        HttpResponse.json({ error: "nope" }, { status: 500 })
      )
    );
    const user = userEvent.setup();
    renderToday();
    const listen = await screen.findByRole("checkbox", { name: "Listen for 10 minutes" });
    await user.click(listen);
    await waitFor(() => expect(listen).not.toBeChecked());
  });

  it("ignores a stale reply that arrives after a newer toggle", async () => {
    // Stateful server: each reply is the state at request time; the first reply is held back
    let estado = structuredClone(mockHoy);
    let soltarPrimera!: () => void;
    const primeraRetenida = new Promise<void>((r) => (soltarPrimera = r));
    let llamadas = 0;
    server.use(
      http.post(`${API}/progreso/habitos/:id/marcar/`, async ({ params, request }) => {
        const { hecho } = (await request.json()) as { hecho: boolean };
        estado = { ...estado, habitos: estado.habitos.map((h) => (h.id === params.id ? { ...h, hecho } : h)) };
        const respuesta = structuredClone(estado);
        if (++llamadas === 1) await primeraRetenida;
        return HttpResponse.json(respuesta);
      })
    );
    const user = userEvent.setup();
    renderToday();
    const listen = await screen.findByRole("checkbox", { name: "Listen for 10 minutes" });
    const words = screen.getByRole("checkbox", { name: "Learn 5 new words" });
    await user.click(listen); // reply 1 (held): words still done
    await user.click(words); // reply 2: words undone
    await waitFor(() => expect(llamadas).toBe(2));
    await new Promise((r) => setTimeout(r, 20));
    soltarPrimera();
    await new Promise((r) => setTimeout(r, 20));
    expect(words).not.toBeChecked();
    expect(listen).toBeChecked();
  });

  it("rolls back only the habit whose check failed", async () => {
    let soltarFallo!: () => void;
    const falloRetenido = new Promise<void>((r) => (soltarFallo = r));
    server.use(
      http.post(`${API}/progreso/habitos/:id/marcar/`, async ({ params }) => {
        if (params.id === "h3") {
          await falloRetenido;
          return HttpResponse.json({ error: "nope" }, { status: 500 });
        }
        return HttpResponse.json({
          ...mockHoy,
          habitos: mockHoy.habitos.map((h) => (h.id === "h1" ? { ...h, hecho: false, hechoA: null } : h)),
        });
      })
    );
    const user = userEvent.setup();
    renderToday();
    const listen = await screen.findByRole("checkbox", { name: "Listen for 10 minutes" });
    const words = screen.getByRole("checkbox", { name: "Learn 5 new words" });
    await user.click(listen); // will fail
    await user.click(words); // succeeds: words undone
    await waitFor(() => expect(words).not.toBeChecked());
    soltarFallo();
    await waitFor(() => expect(listen).not.toBeChecked());
    expect(words).not.toBeChecked();
  });

  it("marks today as done in the week once every habit is checked", async () => {
    server.use(
      http.post(`${API}/progreso/habitos/:id/marcar/`, () =>
        HttpResponse.json({ ...mockHoy, habitos: mockHoy.habitos.map((h) => ({ ...h, hecho: true })) })
      )
    );
    const user = userEvent.setup();
    renderToday();
    const semana = await screen.findByRole("list", { name: "Last 7 days" });
    expect(within(semana).getByLabelText("Tuesday: today")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Listen for 10 minutes" }));
    expect(await within(semana).findByLabelText("Tuesday: today, all habits done")).toBeInTheDocument();
  });

  it("taps once on devices with haptics when the last habit is checked", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    server.use(
      http.post(`${API}/progreso/habitos/:id/marcar/`, () =>
        HttpResponse.json({ ...mockHoy, habitos: mockHoy.habitos.map((h) => ({ ...h, hecho: true })) })
      )
    );
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("checkbox", { name: "Listen for 10 minutes" }));
    await screen.findByRole("heading", { name: /All done/ });
    expect(vibrate).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("does not toggle the lesson habit by hand", async () => {
    const user = userEvent.setup();
    renderToday();
    const lesson = await screen.findByRole("checkbox", { name: "Finish 1 lesson" });
    await user.click(lesson);
    expect(lesson).not.toBeChecked();
  });

  it("edits habits: rename, add, remove and save", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));

    const nombre1 = screen.getByRole("textbox", { name: "Habit 1 name" });
    await user.clear(nombre1);
    await user.type(nombre1, "Read a page");
    await user.click(screen.getByRole("button", { name: "Remove habit 3" }));
    await user.click(screen.getByRole("button", { name: "Add habit" }));
    await user.type(screen.getByRole("textbox", { name: "Habit 3 name" }), "Sing a song");
    await user.click(screen.getByRole("button", { name: "Save habits" }));

    expect(await screen.findByRole("checkbox", { name: "Read a page" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Sing a song" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Listen for 10 minutes" })).not.toBeInTheDocument();
  });

  it("shows the server's error and stays in edit mode", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));
    await user.click(screen.getByRole("button", { name: "Add habit" }));
    await user.click(screen.getByRole("button", { name: "Save habits" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Every habit needs a name.");
    expect(screen.getByRole("button", { name: "Save habits" })).toBeInTheDocument();
  });

  it("moves focus into the editor and back to Edit on cancel", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));
    expect(screen.getByRole("textbox", { name: "Habit 1 name" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Edit habits" })).toHaveFocus();
  });

  it("focuses the new habit's name when one is added", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));
    await user.click(screen.getByRole("button", { name: "Add habit" }));
    expect(screen.getByRole("textbox", { name: "Habit 4 name" })).toHaveFocus();
  });

  it("returns focus to Edit after saving", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));
    await user.click(screen.getByRole("button", { name: "Save habits" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit habits" })).toHaveFocus());
  });

  it("cancel discards edits", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(await screen.findByRole("button", { name: "Edit habits" }));
    await user.clear(screen.getByRole("textbox", { name: "Habit 1 name" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("checkbox", { name: "Learn 5 new words" })).toBeInTheDocument();
  });
});
