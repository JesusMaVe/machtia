import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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
import { mockUser } from "@/test/mocks/data";
import { AuthProvider } from "../../context/AuthContext";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

function renderAt(path: "/login" | "/register") {
  const rootRoute = createRootRoute();
  const routes = [
    createRoute({ getParentRoute: () => rootRoute, path: "/login", component: LoginForm }),
    createRoute({ getParentRoute: () => rootRoute, path: "/register", component: RegisterForm }),
    createRoute({ getParentRoute: () => rootRoute, path: "/aprende", component: () => <p>Today page</p> }),
  ];
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
  return userEvent.setup();
}

describe("LoginForm", () => {
  it("logs in and goes to Today", async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/auth/login/`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ status: "success", user: mockUser });
      })
    );
    const user = renderAt("/login");

    await user.type(await screen.findByLabelText("Email"), "Ana@Example.com");
    await user.type(screen.getByLabelText("Password"), "Caracol123!xyz");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Today page")).toBeInTheDocument();
    expect(body).toEqual({ email: "ana@example.com", password: "Caracol123!xyz" });
  });

  it("shows field errors without calling the server", async () => {
    const user = renderAt("/login");
    await user.click(await screen.findByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter your email.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("explains wrong credentials", async () => {
    server.use(
      http.post(`${API}/auth/login/`, () =>
        HttpResponse.json({ status: "error", message: "Credenciales inválidas" }, { status: 401 })
      )
    );
    const user = renderAt("/login");
    await user.type(await screen.findByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That email and password don't match.");
    expect(screen.queryByText("Today page")).not.toBeInTheDocument();
  });

  it("shows and hides the password", async () => {
    const user = renderAt("/login");
    const input = await screen.findByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
  });

  it("posts the form so credentials never land in the URL", async () => {
    renderAt("/login");
    const form = (await screen.findByLabelText("Email")).closest("form");
    expect(form).toHaveAttribute("method", "post");
  });
});

describe("RegisterForm", () => {
  it("tracks the 12-character rule as you type", async () => {
    const user = renderAt("/register");
    await user.type(await screen.findByLabelText("Password"), "Caracol");
    expect(screen.getByText("7 of 12 characters")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Password"), "123!xyz");
    expect(screen.getByText("Strong enough")).toBeInTheDocument();
  });

  it("flags passwords that don't match", async () => {
    const user = renderAt("/register");
    await user.type(await screen.findByLabelText("Your name"), "Ana");
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "Caracol123!xyz");
    await user.type(screen.getByLabelText("Repeat password"), "Caracol123!xy");
    await user.click(screen.getByRole("button", { name: "Create my snail" }));

    expect(await screen.findByText("Passwords don't match yet.")).toBeInTheDocument();
  });

  it("creates the account and goes to Today", async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/auth/register/`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ status: "success", user: mockUser }, { status: 201 });
      })
    );
    const user = renderAt("/register");
    await user.type(await screen.findByLabelText("Your name"), "Ana");
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "Caracol123!xyz");
    await user.type(screen.getByLabelText("Repeat password"), "Caracol123!xyz");
    await user.click(screen.getByRole("button", { name: "Create my snail" }));

    await waitFor(() => expect(screen.getByText("Today page")).toBeInTheDocument());
    expect(body).toEqual({ nombre: "Ana", email: "ana@example.com", password: "Caracol123!xyz" });
  });
});
