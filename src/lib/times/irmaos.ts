import type { PessoaTime } from "./tipos";

/* Irmãos são filhos do mesmo inscrito principal (T4). */
export function saoIrmaos(a: PessoaTime, b: PessoaTime): boolean {
  return Boolean(a.familiaId) && a.familiaId === b.familiaId && a.id !== b.id;
}
