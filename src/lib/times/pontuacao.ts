import type { CategoriaTime, PessoaTime, TimeDef } from "./tipos";

export interface EstadoTime {
  timeId: string;
  categorias: CategoriaTime[];
  criancas: number;
  jovens: number;
  somaIdadeCriancas: number;
  somaIdadeJovens: number;
  familias: Set<string>;
}

export function estadoVazio(time: TimeDef): EstadoTime {
  return {
    timeId: time.id,
    categorias: time.categorias,
    criancas: 0,
    jovens: 0,
    somaIdadeCriancas: 0,
    somaIdadeJovens: 0,
    familias: new Set(),
  };
}

export function adicionar(estado: EstadoTime, pessoas: PessoaTime[]): EstadoTime {
  const novo = { ...estado, familias: new Set(estado.familias) };
  for (const p of pessoas) {
    if (p.categoria === "crianca") {
      novo.criancas += 1;
      novo.somaIdadeCriancas += p.idade;
    } else {
      novo.jovens += 1;
      novo.somaIdadeJovens += p.idade;
    }
    if (p.familiaId) novo.familias.add(p.familiaId);
  }
  return novo;
}

const media = (soma: number, n: number) => (n === 0 ? 0 : soma / n);
const amplitude = (valores: number[]) => (valores.length ? Math.max(...valores) - Math.min(...valores) : 0);

export const aceitamCategoria = (estados: EstadoTime[], categoria: CategoriaTime): EstadoTime[] =>
  estados.filter((e) => e.categorias.includes(categoria));

/*
 * Custo do desequilíbrio (T3/T15): a contagem por categoria domina (garante ±1);
 * a média de idade só desempata. T18: cada categoria é medida apenas entre os times que a
 * aceitam — senão um time só de jovens manteria a amplitude de crianças alta para sempre.
 */
export function custo(estados: EstadoTime[]): number {
  const criancas = aceitamCategoria(estados, "crianca");
  const jovens = aceitamCategoria(estados, "jovem");
  return (
    1000 * amplitude(criancas.map((e) => e.criancas)) +
    1000 * amplitude(jovens.map((e) => e.jovens)) +
    amplitude(criancas.filter((e) => e.criancas > 0).map((e) => media(e.somaIdadeCriancas, e.criancas))) +
    amplitude(jovens.filter((e) => e.jovens > 0).map((e) => media(e.somaIdadeJovens, e.jovens)))
  );
}
