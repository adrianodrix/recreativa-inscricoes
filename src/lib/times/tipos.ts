/* Módulo puro de montagem de times: sem React, sem banco. */
export type CategoriaTime = "crianca" | "jovem";

export interface PessoaTime {
  id: string;
  nome: string;
  idade: number;
  categoria: CategoriaTime;
  /* Inscrito principal, só para filhos (irmãos = mesmo familiaId). */
  familiaId: string | null;
}

/*
 * Dupla de pais e filhos com responsável (T14). Desde a decisão D1 de T18 a categoria do
 * time vence: o vínculo não prende mais os dois no mesmo time, só gera aviso quando havia
 * um time capaz de acomodar ambos.
 */
export interface VinculoResponsavel {
  criancaId: string;
  responsavelId: string;
}

/* T18: cada time declara quais categorias o formam (ao menos uma). */
export interface TimeDef {
  id: string;
  nome: string;
  categorias: CategoriaTime[];
}

export interface EntradaMontagem {
  pessoas: PessoaTime[];
  vinculos: VinculoResponsavel[];
  times: TimeDef[];
  semente?: number;
}

/* inscritoId -> timeId */
export type Alocacao = Record<string, string>;

export type ErroMontagem =
  | { codigo: "TIMES_INSUFICIENTES"; encontrados: number }
  | { codigo: "SEM_ELEGIVEIS" }
  | { codigo: "SEM_TIME_PARA_CATEGORIA"; categoria: CategoriaTime; pessoas: number };

export interface AvisoMontagem {
  tipo: "irmaos_juntos" | "responsavel_separado" | "desbalanceado" | "fora_da_categoria";
  pessoas: string[];
  timeId?: string;
  mensagem: string;
}

export type ResultadoMontagem =
  | { ok: true; alocacao: Alocacao; semente: number; avisos: AvisoMontagem[] }
  | { ok: false; erro: ErroMontagem };

export const aceita = (time: TimeDef, categoria: CategoriaTime): boolean => time.categorias.includes(categoria);

export const rotuloCategoria = (categoria: CategoriaTime): string => (categoria === "crianca" ? "crianças" : "jovens");
