import { describe, expect, it } from "vitest";
import { buscaDoLocal, urlMapaEmbutido, urlWaze } from "./mapas";

const endereco = "  Rua das Flores, 123 - Centro, São Paulo/SP ";

describe("buscaDoLocal", () => {
  it("usa o ponto do link do Maps quando vem em ?q=", () => {
    expect(buscaDoLocal(endereco, "https://maps.google.com/?q=-23.382326,-52.067177")).toBe("-23.382326,-52.067177");
  });

  it("usa as coordenadas do link de lugar (@lat,lng)", () => {
    const link = "https://www.google.com/maps/place/Pra%C3%A7a/@-23.5503,-46.6339,17z/data=!3m1";
    expect(buscaDoLocal(endereco, link)).toBe("-23.5503,-46.6339");
  });

  it("cai no endereço com link curto ou inválido", () => {
    expect(buscaDoLocal(endereco, "https://maps.app.goo.gl/abc123")).toBe("Rua das Flores, 123 - Centro, São Paulo/SP");
    expect(buscaDoLocal(endereco, "não é link")).toBe("Rua das Flores, 123 - Centro, São Paulo/SP");
  });
});

describe("urlMapaEmbutido", () => {
  it("monta o mapa embutível do Google", () => {
    const url = new URL(urlMapaEmbutido("Rua das Flores, 123"));
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps");
    expect(url.searchParams.get("q")).toBe("Rua das Flores, 123");
    expect(url.searchParams.get("output")).toBe("embed");
  });
});

describe("urlWaze", () => {
  it("navega até as coordenadas quando a busca é um ponto", () => {
    const url = new URL(urlWaze("-23.382326,-52.067177"));
    expect(url.origin + url.pathname).toBe("https://waze.com/ul");
    expect(url.searchParams.get("ll")).toBe("-23.382326,-52.067177");
    expect(url.searchParams.get("navigate")).toBe("yes");
  });

  it("busca pelo endereço quando não há coordenadas", () => {
    const url = new URL(urlWaze("Rua das Flores, 123"));
    expect(url.searchParams.get("q")).toBe("Rua das Flores, 123");
    expect(url.searchParams.get("ll")).toBeNull();
  });
});
