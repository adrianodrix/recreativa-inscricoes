-- Quem já foi avisado dos times recebe o texto de alteração, não o de "times montados".
-- O tipo passa a ser decidido por destinatário; o enum e o texto já existiam desde a 0001/0011.
create or replace function public.enfileirar_times_interno(p_evento_id uuid, p_inscritos uuid[], p_tipo public.tipo_aviso, p_sufixo text)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_qtd integer;
begin
  with base as (
    select unnest(p_inscritos) as id
  ), parceiros as (
    select b.id from base b
    union
    select x.inscrito_id
    from base b
    join public.participantes a on a.inscrito_id = b.id
    join public.participacoes pc on pc.id = a.participacao_id and pc.categoria = 'pais_e_filhos'
    join public.participantes x on x.participacao_id = pc.id and x.inscrito_id <> b.id
  ), destinos as (
    select distinct d.inscrito_id, d.telefone
    from parceiros p
    cross join lateral public.destinatario_de(p.id) d
  )
  insert into public.avisos_whatsapp (evento_id, inscrito_id, tipo, telefone, chave_idempotencia)
  select
    p_evento_id,
    d.inscrito_id,
    -- Só quem já recebeu um aviso de times deste evento ouve "houve uma mudança".
    -- Aviso que falhou ou ainda está na fila não conta: para essa pessoa, é a primeira notícia.
    case
      when p_tipo = 'times_confirmacao' and exists (
        select 1 from public.avisos_whatsapp a
        where a.evento_id = p_evento_id
          and a.inscrito_id = d.inscrito_id
          and a.tipo in ('times_confirmacao', 'times_alteracao')
          and a.status = 'enviado'
      ) then 'times_alteracao'::public.tipo_aviso
      else p_tipo
    end,
    d.telefone,
    -- A chave guarda o tipo NOMINAL da rodada, não o efetivo: se a mesma confirmação for
    -- reprocessada, o destinatário cai na mesma chave e não recebe a mensagem duas vezes.
    p_tipo || ':' || p_evento_id || ':' || d.inscrito_id || ':' || p_sufixo
  from destinos d
  on conflict (chave_idempotencia) do nothing;
  get diagnostics v_qtd = row_count;
  return v_qtd;
end;
$$;

revoke execute on function public.enfileirar_times_interno(uuid, uuid[], public.tipo_aviso, text) from public, anon, authenticated;
