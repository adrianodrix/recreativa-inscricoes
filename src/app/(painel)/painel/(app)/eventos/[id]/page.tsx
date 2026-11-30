import { ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alerta } from "@/components/formulario/Alerta";
import { diasAte, emDias, formatarDataExtenso, formatarHora } from "@/lib/datas";
import { exigirLogin } from "@/lib/auth/perfil";
import { pode } from "@/lib/auth/permissoes";
import { listarBrincadeiras } from "@/lib/brincadeiras/consultas";
import { obterEvento } from "@/lib/eventos/consultas";
import { proximoPasso } from "@/lib/eventos/proximo-passo";
import { statusInscricoes } from "@/lib/eventos/status";
import { resumirInscritos } from "@/lib/inscritos/consultas";
import { idEventoEmDestaque, resumirPaginaInicial } from "@/lib/pagina-inicial/consultas";
import { listarTimes } from "@/lib/times/consultas";
import { PainelStatus } from "../PainelStatus";
import { CartaoWhatsapp } from "../CartaoWhatsapp";
import { CartaoBrincadeiras } from "./CartaoBrincadeiras";
import { CartaoCategorias } from "./CartaoCategorias";
import { CartaoComida } from "./CartaoComida";
import { CartaoPaginaInicial } from "./CartaoPaginaInicial";
import { CartaoTimes } from "./CartaoTimes";
import styles from "../../painel.module.css";
import { Trilha, trilhaEventos } from "@/components/painel/Trilha";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const evento = await obterEvento(id);
  return { title: evento?.nome ?? "Evento" };
}

/* Painel do evento: situação das inscrições, próximo passo e números; cada cartão leva à sua tela. A edição fica em /editar. */
export default async function PaginaEvento({ params, searchParams }: Props) {
  const [{ id }, query, usuario] = await Promise.all([params, searchParams, exigirLogin()]);
  const [evento, resumo, brincadeiras, times, pagina, destaque] = await Promise.all([
    obterEvento(id),
    resumirInscritos(id),
    listarBrincadeiras(id),
    listarTimes(id),
    resumirPaginaInicial(id),
    idEventoEmDestaque(),
  ]);
  if (!evento) notFound();
  const elegiveis = resumo.porCategoria.crianca + resumo.porCategoria.jovem;
  const passo = proximoPasso({
    status: statusInscricoes(evento, evento.total_inscritos),
    inscricoes_inicio: evento.inscricoes_inicio,
    inscricoes_fim: evento.inscricoes_fim,
    data_evento: evento.data_evento,
    times: times.length,
    montados: times.some((t) => t.membros > 0),
    montagem_status: evento.montagem_status,
    elegiveis,
  });

  const dataExtenso = formatarDataExtenso(evento.data_evento);

  return (
    <>
      <div className={styles.titulo}>
        <div>
          <Trilha passos={[trilhaEventos]} />
          <h1>{evento.nome}</h1>
          <p className="rc-hint">
            {dataExtenso.charAt(0).toUpperCase() + dataExtenso.slice(1)} · {formatarHora(evento.hora_inicio)} às {formatarHora(evento.hora_fim)} · {emDias(diasAte(evento.data_evento))}
          </p>
        </div>
        <div className={styles.acoes}>
          {pode(usuario.perfil, "editar_evento") && (
            <Link href={`/painel/eventos/${id}/editar`} className="rc-btn rc-btn--secondary rc-btn--sm">
              <Pencil className="rc-icon" aria-hidden="true" /> Editar evento
            </Link>
          )}
          <a href={`/${evento.slug}`} target="_blank" rel="noreferrer" className="rc-btn rc-btn--sm">
            <ExternalLink className="rc-icon" aria-hidden="true" /> /{evento.slug}
          </a>
        </div>
      </div>
      {query.salvo && <Alerta tipo="success">Evento salvo.</Alerta>}
      <div className={styles.painelEvento}>
        <PainelStatus evento={evento} perfil={usuario.perfil} passo={passo} />
        <CartaoCategorias eventoId={id} contagem={resumo.porCategoria} />
        <CartaoBrincadeiras eventoId={id} perfil={usuario.perfil} brincadeiras={brincadeiras} />
        <CartaoTimes eventoId={id} perfil={usuario.perfil} times={times} porCategoria={{ crianca: resumo.porCategoria.crianca, jovem: resumo.porCategoria.jovem }} montagem={evento.montagem_status} />
        <CartaoComida eventoId={id} perfil={usuario.perfil} limites={evento.limites} contagem={resumo.comida} />
        <CartaoPaginaInicial
          eventoId={id}
          slug={evento.slug}
          perfil={usuario.perfil}
          publicado={evento.publicado}
          emDestaque={destaque === id}
          resumo={pagina}
        />
        <CartaoWhatsapp eventoId={id} perfil={usuario.perfil} />
      </div>
    </>
  );
}
