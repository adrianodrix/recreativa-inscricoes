import type { NivelOcupacao } from "@/components/painel/Ocupacao";
import type { CategoriaTime } from "./tipos";

export interface EquilibrioTime {
  /* Tamanho esperado de cada time: elegíveis divididos igualmente (arredondado para cima). */
  cota: number;
  nivel: NivelOcupacao;
  legenda: string;
}

/*
 * Como um time está em relação aos outros (T3: diferença máxima de 1 pessoa).
 * `contagens` são os membros de todos os times, incluindo este.
 */
export function equilibrioDoTime(membros: number, contagens: number[], elegiveis: number): EquilibrioTime {
  const cota = contagens.length > 0 ? Math.ceil(elegiveis / contagens.length) : 0;
  const maior = Math.max(0, ...contagens);
  const menor = Math.min(...contagens);
  if (maior === 0) return { cota, nivel: "normal", legenda: "Sem membros ainda" };
  if (maior - menor <= 1) return { cota, nivel: "ok", legenda: "Equilibrado" };
  if (membros === maior) return { cota, nivel: "critico", legenda: `${membros - menor} a mais que o menor time` };
  if (membros === menor) return { cota, nivel: "atencao", legenda: `${maior - membros} a menos que o maior time` };
  return { cota, nivel: "ok", legenda: "Equilibrado" };
}

/*
 * T18: a cota e a comparação valem dentro do grupo de times que aceita o mesmo conjunto de
 * categorias. Sem isso, um time só de crianças seria comparado com os de jovens e apareceria
 * como desequilibrado para sempre.
 */
export function equilibrioPorTime(
  times: { id: string; categorias: CategoriaTime[] }[],
  membrosPorTime: Record<string, number>,
  porCategoria: Record<CategoriaTime, number>,
): Record<string, EquilibrioTime> {
  const assinatura = (categorias: CategoriaTime[]) => [...categorias].sort().join("+");
  const resultado: Record<string, EquilibrioTime> = {};
  for (const time of times) {
    const grupo = times.filter((t) => assinatura(t.categorias) === assinatura(time.categorias));
    const contagens = grupo.map((t) => membrosPorTime[t.id] ?? 0);
    const elegiveis = time.categorias.reduce((soma, c) => soma + (porCategoria[c] ?? 0), 0);
    resultado[time.id] = equilibrioDoTime(membrosPorTime[time.id] ?? 0, contagens, elegiveis);
  }
  return resultado;
}

export const contarPorCategoria = (pessoas: { categoria: CategoriaTime }[]): Record<CategoriaTime, number> => ({
  crianca: pessoas.filter((p) => p.categoria === "crianca").length,
  jovem: pessoas.filter((p) => p.categoria === "jovem").length,
});
