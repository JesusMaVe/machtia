import { test, expect, type Page } from "@playwright/test";

const PASSWORD = "Caracol123!xyz";

async function register(page: Page, email: string) {
  await page.goto("/register");
  await page.getByLabel("Your name", { exact: true }).fill("Ana");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repeat password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my snail" }).click();
  await page.waitForURL("**/aprende");
}

async function logout(page: Page) {
  await page.getByRole("button", { name: "Profile menu" }).click();
  await page.getByRole("menuitem", { name: /cerrar sesión/i }).click();
  await page.waitForURL("**/");
}

test.describe("Authentication", () => {
  test("landing links to log in and register", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /iniciar sesión/i }).click();
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await page.getByRole("link", { name: "Meet your snail" }).click();
    await expect(page.getByRole("heading", { name: "Meet your snail" })).toBeVisible();
  });

  test("register, log out and log back in", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.test`;
    await register(page, email);
    await logout(page);

    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("**/aprende");

    await page.goto("/login");
    await expect(page).toHaveURL(/\/aprende$/);
  });

  test("wrong credentials show an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill("nobody@example.test");
    await page.getByLabel("Password", { exact: true }).fill("wrong-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert")).toHaveText("That email and password don't match.");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("validates fields before calling the server", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill("invalid-email");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("That doesn't look like an email.")).toBeVisible();
    await expect(page.getByText("Enter your password.")).toBeVisible();
  });
});
