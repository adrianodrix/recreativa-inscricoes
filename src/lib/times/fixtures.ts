import type { CategoriaTime, PessoaTime, TimeDef } from "./tipos";

const AMBAS: CategoriaTime[] = ["crianca", "jovem"];

export const QUATRO_TIMES: TimeDef[] = [
  { id: "t1", nome: "Time 1", categorias: AMBAS },
  { id: "t2", nome: "Time 2", categorias: AMBAS },
  { id: "t3", nome: "Time 3", categorias: AMBAS },
  { id: "t4", nome: "Time 4", categorias: AMBAS },
];

/* O caso de T18: vários times de jovens e um único de crianças. */
export const TIMES_SEGREGADOS: TimeDef[] = [
  { id: "j1", nome: "Jovens 1", categorias: ["jovem"] },
  { id: "j2", nome: "Jovens 2", categorias: ["jovem"] },
  { id: "j3", nome: "Jovens 3", categorias: ["jovem"] },
  { id: "j4", nome: "Jovens 4", categorias: ["jovem"] },
  { id: "k1", nome: "Crianças", categorias: ["crianca"] },
];

/* Gera pessoas determinísticas: idades espalhadas, famílias com 1–3 filhos. */
export function gerarPessoas(criancas: number, jovens: number): PessoaTime[] {
  const lista: PessoaTime[] = [];
  for (let i = 0; i < criancas; i++) {
    lista.push({ id: `c${i}`, nome: `Criança ${i}`, idade: 3 + (i % 6), categoria: "crianca", familiaId: `fam${Math.floor(i / 2)}` });
  }
  for (let i = 0; i < jovens; i++) {
    lista.push({ id: `j${i}`, nome: `Jovem ${i}`, idade: 9 + (i % 22), categoria: "jovem", familiaId: i % 3 === 0 ? `fam${i}` : null });
  }
  return lista;
}
