import { describe, it, expect } from "vitest";
import { loginSchema, registerSchema, passwordCheck } from "./validations";

const valid = {
  nombre: "Ana",
  email: "Ana@Example.com",
  password: "Caracol123!xyz",
  confirmPassword: "Caracol123!xyz",
};

describe("loginSchema", () => {
  it("trims and lowercases the email", () => {
    expect(loginSchema.parse({ email: " Test@Example.COM ", password: "x" }).email).toBe(
      "test@example.com"
    );
  });

  it("rejects empty or malformed emails and empty passwords", () => {
    expect(loginSchema.safeParse({ email: "", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "notanemail", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("accepts a password the backend accepts", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("requires 12 characters, like the backend", () => {
    const r = registerSchema.safeParse({
      ...valid,
      password: "Caracol123!",
      confirmPassword: "Caracol123!",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Use at least 12 characters.");
  });

  it("requires 3 kinds of characters", () => {
    const p = "caracolcaracol";
    expect(registerSchema.safeParse({ ...valid, password: p, confirmPassword: p }).success).toBe(
      false
    );
  });

  it("flags mismatched passwords on the confirm field", () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: "different" });
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(["confirmPassword"]);
  });

  it("requires a name", () => {
    expect(registerSchema.safeParse({ ...valid, nombre: "  " }).success).toBe(false);
  });
});

describe("passwordCheck", () => {
  it("counts length and character kinds", () => {
    expect(passwordCheck("abc")).toEqual({ length: 3, longEnough: false, mixedEnough: false });
    expect(passwordCheck("Caracol123!xyz")).toEqual({
      length: 14,
      longEnough: true,
      mixedEnough: true,
    });
  });
});
