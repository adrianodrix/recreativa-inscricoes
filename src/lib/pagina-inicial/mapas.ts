/*
 * Endereços para a seção "Como chegar". Link curto do Maps (maps.app.goo.gl/…)
 * não pode ser embutido, então o mapa usa o ponto do link quando ele está
 * explícito (`?q=` ou `@lat,lng`) e, se não, o endereço em texto.
 */

const COORDENADAS = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/;

/* O que buscar no mapa: o ponto escolhido no link do Maps ou o endereço. */
export function buscaDoLocal(endereco: string, linkMaps: string): string {
  try {
    const url = new URL(linkMaps);
    const q = url.searchParams.get("q") ?? url.searchParams.get("query");
    if (q?.trim()) return q.trim();
    const coords = url.pathname.match(COORDENADAS);
    if (coords) return `${coords[1]},${coords[2]}`;
  } catch {
    // link inválido: segue com o endereço
  }
  return endereco.trim();
}

/* Mapa do Google embutível sem chave de API (formato `output=embed`). */
export function urlMapaEmbutido(busca: string): string {
  const params = new URLSearchParams({ q: busca, output: "embed", hl: "pt-BR" });
  return `https://www.google.com/maps?${params}`;
}

/* Abre o Waze (app ou site) já pronto para traçar a rota até o local. */
export function urlWaze(busca: string): string {
  const coords = busca.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  const params = coords
    ? new URLSearchParams({ ll: `${coords[1]},${coords[2]}`, navigate: "yes" })
    : new URLSearchParams({ q: busca, navigate: "yes" });
  return `https://waze.com/ul?${params}`;
}
