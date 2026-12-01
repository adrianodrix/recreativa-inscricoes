-- Dicas de chegada (estacionamento, portão de entrada, ponto de referência),
-- opcionais, mostradas na seção "Como chegar" da página inicial. Texto rico,
-- no mesmo formato de recomendacoes e regras_gerais.
alter table public.eventos add column dicas_chegada jsonb;

-- Mesma função da 0014, só com 'dicas_chegada' a mais. O create or replace
-- mantém os grants de lá (só authenticated e service_role executam direto).
create or replace function public.evento_publico_json(e public.eventos, p_total integer)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id, 'nome', e.nome, 'slug', e.slug, 'edicao', e.edicao,
    'subtitulo', e.subtitulo, 'descricao', e.descricao,
    'data_evento', e.data_evento, 'hora_inicio', e.hora_inicio, 'hora_fim', e.hora_fim,
    'endereco', e.endereco, 'link_maps', e.link_maps, 'link_fotos', e.link_fotos,
    'dicas_chegada', e.dicas_chegada,
    'boas_vindas', e.boas_vindas, 'agradecimento', e.agradecimento,
    'recomendacoes', e.recomendacoes, 'regras_gerais', e.regras_gerais,
    'valor_inscricao', e.valor_inscricao,
    'inscricoes_inicio', e.inscricoes_inicio, 'inscricoes_fim', e.inscricoes_fim,
    'capa_path', e.capa_path, 'limite_inscritos', e.limite_inscritos, 'total_inscritos', p_total,
    'motivo_fechado', public.motivo_fechado(e, p_total)
  );
$$;
