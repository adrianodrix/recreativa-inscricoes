import { saoIrmaos } from "./irmaos";
import { aceitamCategoria, adicionar, estadoVazio } from "./pontuacao";
import { aceita, rotuloCategoria, type Alocacao, type AvisoMontagem, type CategoriaTime, type EntradaMontagem } from "./tipos";

/* Avisos não bloqueantes para o quadro de edição manual (T6, item 7 do algoritmo). */
export function avaliarAlocacao(entrada: EntradaMontagem, alocacao: Alocacao): AvisoMontagem[] {
  const alocadas = entrada.pessoas.filter((p) => alocacao[p.id]);
  const avisos: AvisoMontagem[] = [];

  for (const time of entrada.times) {
    const membros = alocadas.filter((p) => alocacao[p.id] === time.id);
    for (let i = 0; i < membros.length; i++) {
      for (let j = i + 1; j < membros.length; j++) {
        if (saoIrmaos(membros[i], membros[j])) {
          avisos.push({
            tipo: "irmaos_juntos",
            pessoas: [membros[i].id, membros[j].id],
            timeId: time.id,
            mensagem: `${membros[i].nome} e ${membros[j].nome} são irmãos e estão no mesmo time (${time.nome}).`,
          });
        }
      }
    }
    const fora = membros.filter((p) => !aceita(time, p.categoria));
    for (const p of fora) {
      avisos.push({
        tipo: "fora_da_categoria",
        pessoas: [p.id],
        timeId: time.id,
        mensagem: `${p.nome} não pode ficar em ${time.nome}: o time não é formado por ${rotuloCategoria(p.categoria)}.`,
      });
    }
  }

  return [...avisos, ...avisosDeVinculo(entrada, alocacao), ...avisosDeEquilibrio(entrada, alocacao)];
}

/*
 * D1 de T18: a categoria do time vence, então criança e responsável podem ficar separados.
 * Só avisa quando existia um time capaz de receber os dois — senão o aviso seria inevitável
 * e viraria ruído em todo evento com times por categoria.
 */
export function avisosDeVinculo(entrada: EntradaMontagem, alocacao: Alocacao): AvisoMontagem[] {
  const porId = new Map(entrada.pessoas.map((p) => [p.id, p]));
  const avisos: AvisoMontagem[] = [];
  for (const v of entrada.vinculos) {
    const crianca = porId.get(v.criancaId);
    const resp = porId.get(v.responsavelId);
    const a = alocacao[v.criancaId];
    const b = alocacao[v.responsavelId];
    if (!crianca || !resp || !a || !b || a === b) continue;
    if (!entrada.times.some((t) => aceita(t, crianca.categoria) && aceita(t, resp.categoria))) continue;
    avisos.push({
      tipo: "responsavel_separado",
      pessoas: [v.criancaId, v.responsavelId],
      mensagem: `${resp.nome} acompanha ${crianca.nome} e estão em times diferentes.`,
    });
  }
  return avisos;
}

/* T15 com T18: a diferença de ±1 é medida dentro de cada categoria, entre os times que a aceitam. */
function avisosDeEquilibrio(entrada: EntradaMontagem, alocacao: Alocacao): AvisoMontagem[] {
  const alocadas = entrada.pessoas.filter((p) => alocacao[p.id]);
  const estados = entrada.times.map((t) => adicionar(estadoVazio(t), alocadas.filter((p) => alocacao[p.id] === t.id)));
  const avisos: AvisoMontagem[] = [];
  for (const categoria of ["crianca", "jovem"] as CategoriaTime[]) {
    const grupo = aceitamCategoria(estados, categoria);
    if (grupo.length < 2) continue;
    const contagens = grupo.map((e) => (categoria === "crianca" ? e.criancas : e.jovens));
    if (Math.max(...contagens) - Math.min(...contagens) > 1) {
      avisos.push({
        tipo: "desbalanceado",
        pessoas: [],
        mensagem: `Os times de ${rotuloCategoria(categoria)} estão desbalanceados: diferença maior que 1.`,
      });
    }
  }
  return avisos;
}
