import { describe, it, expect } from "vitest";
import { sanitizeFilename } from "@/lib/download";

describe("sanitizeFilename", () => {
  it("elimina tildes", () => {
    expect(sanitizeFilename("José")).toBe("Jose");
    expect(sanitizeFilename("Martín Núñez")).toBe("MartinNunez");
  });

  it("elimina espacios", () => {
    expect(sanitizeFilename("Juan Perez")).toBe("JuanPerez");
    expect(sanitizeFilename("  Ana  Maria  ")).toBe("AnaMaria");
  });

  it("elimina caracteres no alfanuméricos", () => {
    expect(sanitizeFilename("Ana@#$%")).toBe("Ana");
    expect(sanitizeFilename("User_123")).toBe("User123");
    expect(sanitizeFilename("Juan-Perez.v2")).toBe("JuanPerezv2");
  });

  it("conserva números", () => {
    expect(sanitizeFilename("Jugador 42")).toBe("Jugador42");
  });

  it("devuelve 'Jugador' ante input vacío", () => {
    expect(sanitizeFilename("")).toBe("Jugador");
    expect(sanitizeFilename("   ")).toBe("Jugador");
  });

  it("devuelve 'Jugador' ante sólo símbolos", () => {
    expect(sanitizeFilename("@#$%")).toBe("Jugador");
    expect(sanitizeFilename("¡?¿!")).toBe("Jugador");
  });

  it("matchea el ejemplo de la especificación", () => {
    expect(sanitizeFilename("Juan Perez")).toBe("JuanPerez");
  });
});
