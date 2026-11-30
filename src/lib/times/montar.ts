import { avisosDeVinculo } from "./avaliar";
import { adicionar, custo, estadoVazio, type EstadoTime } from "./pontuacao";
import { criarRng, embaralhar, novaSemente } from "./rng";
import { aceita, rotuloCategoria, type AvisoMontagem, type Alocacao, type CategoriaTime, type EntradaMontagem, type ErroMontagem, type PessoaTime, type ResultadoMontagem } from "./tipos";

const CATEGORIAS: CategoriaTime[] = ["crianca", "jovem"];

/*
 * Distribui as pessoas pelos times de forma gulosa e balanceada: cada uma vai para o time
 * que deixa o conjunto menos desequilibrado, entre os que aceitam a sua categoria (T18),
 * evitando times que já tenham um irmão dela (T4). Determinística pela semente.
 */
export function montarTimes(entrada: EntradaMontagem): ResultadoMontagem {
  if (entrada.times.length < 2) return { ok: false, erro: { codigo: "TIMES_INSUFICIENTES", encontrados: entrada.times.length } };
  if (entrada.pessoas.length === 0) return { ok: false, erro: { codigo: "SEM_ELEGIVEIS" } };

  const faltante = categoriaSemTime(entrada);
  if (faltante) return { ok: false, erro: faltante };

  const semente = entrada.semente ?? novaSemente();
  const rng = criarRng(semente);
  /* Idade decrescente distribui as médias; o embaralhamento semeado decide os empates. */
  const ordenadas = embaralhar(entrada.pessoas, rng).sort((a, b) => b.idade - a.idade);

  let estados = entrada.times.map(estadoVazio);
  const alocacao: Alocacao = {};
  const avisos: AvisoMontagem[] = [];

  for (const pessoa of ordenadas) {
    const compativeis = estados.filter((e) => e.categorias.includes(pessoa.categoria));
    const livres = compativeis.filter((e) => !pessoa.familiaId || !e.familias.has(pessoa.familiaId));
    if (livres.length === 0) avisos.push(avisoIrmaosJuntos(pessoa, compativeis.length));
    const candidatos = livres.length > 0 ? livres : compativeis;
    const escolhido = melhorTime(estados, candidatos, pessoa, rng);
    estados = estados.map((e) => (e.timeId === escolhido ? adicionar(e, [pessoa]) : e));
    alocacao[pessoa.id] = escolhido;
  }

  return { ok: true, alocacao, semente, avisos: [...avisos, ...avisosDeVinculo(entrada, alocacao)] };
}

/* Inscritos de uma categoria sem nenhum time que a aceite travam a montagem (D5 de T18). */
function categoriaSemTime(entrada: EntradaMontagem): ErroMontagem | null {
  for (const categoria of CATEGORIAS) {
    const pessoas = entrada.pessoas.filter((p) => p.categoria === categoria).length;
    if (pessoas > 0 && !entrada.times.some((t) => aceita(t, categoria))) {
      return { codigo: "SEM_TIME_PARA_CATEGORIA", categoria, pessoas };
    }
  }
  return null;
}

function avisoIrmaosJuntos(pessoa: PessoaTime, compativeis: number): AvisoMontagem {
  const motivo =
    compativeis === 1
      ? `só existe um time de ${rotuloCategoria(pessoa.categoria)}`
      : `todos os times de ${rotuloCategoria(pessoa.categoria)} já têm um irmão seu`;
  return {
    tipo: "irmaos_juntos",
    pessoas: [pessoa.id],
    mensagem: `${pessoa.nome} ficará no mesmo time de um irmão: ${motivo}.`,
  };
}

/* Menor custo após simular a adição; empates decididos pelo sorteio semeado. */
function melhorTime(estados: EstadoTime[], candidatos: EstadoTime[], pessoa: PessoaTime, rng: () => number): string {
  let melhores: string[] = [];
  let menor = Number.POSITIVE_INFINITY;
  for (const c of candidatos) {
    const simulado = estados.map((e) => (e.timeId === c.timeId ? adicionar(e, [pessoa]) : e));
    const valor = custo(simulado);
    if (valor < menor - 1e-9) {
      menor = valor;
      melhores = [c.timeId];
    } else if (Math.abs(valor - menor) <= 1e-9) {
      melhores.push(c.timeId);
    }
  }
  return melhores[Math.floor(rng() * melhores.length)];
}
