import { describe, expect, it } from "vitest";
import { mockTarjetaPalabra } from "@/test/mocks/data";
import { diccionarioApi } from "./diccionarioApi";

describe("diccionarioApi.buscar", () => {
  it("returns the word card", async () => {
    await expect(diccionarioApi.buscar("coffee")).resolves.toEqual(mockTarjetaPalabra);
  });

  it("rejects with 404 when the word is not in the dictionary", async () => {
    await expect(diccionarioApi.buscar("qwzx")).rejects.toMatchObject({ status: 404 });
  });

  it("rejects with 503 when the dictionary is down", async () => {
    await expect(diccionarioApi.buscar("latte")).rejects.toMatchObject({ status: 503 });
  });

  it("rejects with 400 for input that is not a single English word", async () => {
    await expect(diccionarioApi.buscar("a b")).rejects.toMatchObject({ status: 400 });
  });
});
