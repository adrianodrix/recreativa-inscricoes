"use client";

import { useActionState } from "react";
import { Alerta } from "@/components/formulario/Alerta";
import { BotaoEnviar } from "@/components/formulario/BotaoEnviar";
import { CampoTexto } from "@/components/formulario/CampoTexto";
import { UploadImagem } from "@/components/upload/UploadImagem";
import type { TimeLinha } from "@/lib/times/consultas";
import { salvarTime, type EstadoFormTime } from "./actions";
import styles from "../../../painel.module.css";

/* T18: quem forma o time. Sem marcação explícita, um time novo aceita as duas categorias. */
const CATEGORIAS = [
  { valor: "criancas", rotulo: "Crianças", ajuda: "Até 8 anos." },
  { valor: "jovens", rotulo: "Jovens", ajuda: "De 9 a 30 anos, solteiros." },
] as const;

export function FormularioTime({ eventoId, time }: { eventoId: string; time: TimeLinha | null }) {
  const acao = salvarTime.bind(null, eventoId, time?.id ?? null);
  const [estado, enviar] = useActionState<EstadoFormTime, FormData>(acao, {});
  const e = estado.erros ?? {};
  const marcadas = time?.categorias ?? ["criancas", "jovens"];
  return (
    <form action={enviar} className={`rc-card ${styles.secao}`} noValidate>
      <CampoTexto id="nome" name="nome" rotulo="Nome" defaultValue={time?.nome} erro={e.nome} required />
      <fieldset className="rc-fieldset">
        <legend className="rc-legend">Quem forma este time</legend>
        {CATEGORIAS.map((c) => (
          <label key={c.valor} className="rc-choice">
            <input type="checkbox" name="categorias" value={c.valor} defaultChecked={marcadas.includes(c.valor)} />
            <span>
              {c.rotulo} <span className="rc-choice__hint">{c.ajuda}</span>
            </span>
          </label>
        ))}
        <p className="rc-hint">A montagem só coloca neste time quem for das categorias marcadas.</p>
        {e.categorias && <p className="rc-error">{e.categorias}</p>}
      </fieldset>
      <UploadImagem name="imagem_path" rotulo="Imagem" prefixo={`times/${eventoId}`} valorInicial={time?.imagem_path} ajuda="Opcional. Sem imagem, usa cor e ícone padrão." />
      {estado.erro && <Alerta tipo="danger">{estado.erro}</Alerta>}
      <div className={styles.acoes}>
        <BotaoEnviar variante={time ? "primary" : "secondary"}>{time ? "Salvar time" : "Cadastrar time"}</BotaoEnviar>
      </div>
    </form>
  );
}
