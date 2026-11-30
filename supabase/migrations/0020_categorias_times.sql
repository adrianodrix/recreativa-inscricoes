-- T18: cada time declara quais categorias o formam (crianças, jovens ou ambas).
-- Decisão D1: a categoria do time vence o vínculo responsável/criança, que na montagem
-- passa a ser apenas aviso. Por isso a regra `responsavel_irmao` da inscrição sai.

create type public.categoria_time as enum ('criancas', 'jovens');

-- Default com as duas categorias preserva o comportamento anterior e os eventos já montados.
alter table public.times
  add column categorias public.categoria_time[] not null default '{criancas,jovens}';

-- Ao menos uma categoria e sem repetição. Só existem dois valores, então a comparação
-- direta basta e evita subconsulta (proibida em check).
alter table public.times
  add constraint times_categorias_validas check (
    cardinality(categorias) between 1 and 2
    and (cardinality(categorias) = 1 or categorias[1] <> categorias[2])
  );

-- Categoria de time de um inscrito, ou nulo se ele não entra em times (T13).
create or replace function public.categoria_time_do_inscrito(p_idade smallint, p_casado boolean)
returns public.categoria_time
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when public.categoria_elegivel(p_idade, p_casado, 'criancas') then 'criancas'::public.categoria_time
    when public.categoria_elegivel(p_idade, p_casado, 'jovens') then 'jovens'::public.categoria_time
  end;
$$;

-- Grava a alocação inteira ({inscrito_id: time_id}) numa transação. Só crianças e jovens (T13),
-- e cada um só em time que aceite a sua categoria (T18).
create or replace function public.salvar_montagem(p_evento_id uuid, p_alocacao jsonb, p_semente integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_par record;
  v_inscrito public.inscritos;
  v_time public.times;
  v_categoria public.categoria_time;
begin
  if public.perfil_atual() <> 'administrador' then
    raise exception using message = 'sem_permissao', errcode = 'P0001';
  end if;
  perform 1 from public.eventos where id = p_evento_id for update;
  if not found then raise exception using message = 'evento_invalido', errcode = 'P0001'; end if;

  delete from public.membros_time m
  where m.evento_id = p_evento_id and not (p_alocacao ? m.inscrito_id::text);

  for v_par in select key as inscrito_id, value as time_id from jsonb_each_text(p_alocacao) loop
    select * into v_inscrito from public.inscritos i
    where i.id = v_par.inscrito_id::uuid and i.evento_id = p_evento_id;
    v_categoria := case when v_inscrito.id is null then null
                        else public.categoria_time_do_inscrito(v_inscrito.idade, v_inscrito.casado) end;
    if v_categoria is null then
      raise exception using message = 'inscrito_nao_elegivel', detail = v_par.inscrito_id, errcode = 'P0001';
    end if;

    select * into v_time from public.times t where t.id = v_par.time_id::uuid and t.evento_id = p_evento_id;
    if not found then
      raise exception using message = 'time_invalido', detail = v_par.time_id, errcode = 'P0001';
    end if;
    if not (v_categoria = any (v_time.categorias)) then
      raise exception using message = 'inscrito_fora_da_categoria', detail = v_par.inscrito_id, errcode = 'P0001';
    end if;

    insert into public.membros_time (evento_id, inscrito_id, time_id)
    values (p_evento_id, v_par.inscrito_id::uuid, v_par.time_id::uuid)
    on conflict (evento_id, inscrito_id) do update set time_id = excluded.time_id, atualizado_em = now();
  end loop;

  update public.eventos set montagem_semente = p_semente where id = p_evento_id;
end;
$$;

revoke execute on function public.salvar_montagem(uuid, jsonb, integer) from public, anon;
grant execute on function public.salvar_montagem(uuid, jsonb, integer) to authenticated, service_role;

-- D1 tornou a regra `responsavel_irmao` desnecessária: o responsável não precisa mais ficar
-- no time da criança, então um irmão mais velho pode acompanhar o irmão menor na dupla de
-- pais e filhos. Recria a função sem aquele bloco; o resto é idêntico à 0007.
create or replace function public.registrar_participacao(p_evento_id uuid, p_part jsonb, p_ids jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  b public.brincadeiras;
  v_tipo text := p_part->>'tipo';
  v_ocupadas integer;
  v_part_id uuid;
  v_inscrito public.inscritos;
  v_filho public.inscritos;
  v_parceiro public.inscritos;
  v_papel public.papel_participante;
  v_ctx jsonb;
begin
  select * into b from public.brincadeiras
  where id = (p_part->>'brincadeira_id')::uuid and evento_id = p_evento_id and ativo;
  if not found then
    perform public.erro_inscricao('brincadeira_invalida', jsonb_build_object('brincadeira_id', p_part->>'brincadeira_id'));
  end if;
  v_ctx := jsonb_build_object('brincadeira_id', b.id, 'nome', b.nome);

  select count(*) into v_ocupadas from public.participacoes where brincadeira_id = b.id;
  if v_ocupadas >= b.limite_participantes then
    perform public.erro_inscricao('brincadeira_lotada', v_ctx);
  end if;

  if v_tipo = 'pessoa' then
    if b.categoria not in ('criancas', 'jovens') then perform public.erro_inscricao('tipo_incompativel', v_ctx); end if;
    select * into v_inscrito from public.inscritos where id = (p_ids->>(p_part->>'pessoa'))::uuid;
    if not found or not public.categoria_elegivel(v_inscrito.idade, v_inscrito.casado, b.categoria) then
      perform public.erro_inscricao('nao_elegivel', v_ctx || jsonb_build_object('ref', p_part->>'pessoa'));
    end if;
    insert into public.participacoes (evento_id, brincadeira_id, categoria) values (p_evento_id, b.id, b.categoria) returning id into v_part_id;
    insert into public.participantes (participacao_id, brincadeira_id, inscrito_id, evento_id, papel)
    values (v_part_id, b.id, v_inscrito.id, p_evento_id, 'pessoa');

  elsif v_tipo = 'casal' then
    if b.categoria <> 'casais' then perform public.erro_inscricao('tipo_incompativel', v_ctx); end if;
    if p_ids->>'conjuge' is null then perform public.erro_inscricao('casal_sem_conjuge', v_ctx); end if;
    insert into public.participacoes (evento_id, brincadeira_id, categoria) values (p_evento_id, b.id, b.categoria) returning id into v_part_id;
    insert into public.participantes (participacao_id, brincadeira_id, inscrito_id, evento_id, papel) values
      (v_part_id, b.id, (p_ids->>'principal')::uuid, p_evento_id, 'conjuge'),
      (v_part_id, b.id, (p_ids->>'conjuge')::uuid, p_evento_id, 'conjuge');

  elsif v_tipo = 'dupla' then
    if b.categoria <> 'pais_e_filhos' then perform public.erro_inscricao('tipo_incompativel', v_ctx); end if;
    select * into v_filho from public.inscritos where id = (p_ids->>(p_part->>'filho'))::uuid and vinculo = 'filho';
    if not found then perform public.erro_inscricao('filho_invalido', v_ctx || jsonb_build_object('ref', p_part->>'filho')); end if;

    if jsonb_typeof(p_part->'parceiro') = 'string' then
      if p_part->>'parceiro' not in ('principal', 'conjuge') or p_part->>'papel' not in ('pai', 'mae') then
        perform public.erro_inscricao('parceiro_invalido', v_ctx);
      end if;
      select * into v_parceiro from public.inscritos where id = (p_ids->>(p_part->>'parceiro'))::uuid;
      if not found then perform public.erro_inscricao('parceiro_invalido', v_ctx); end if;
      v_papel := (p_part->>'papel')::public.papel_participante;
    else
      select * into v_parceiro from public.inscritos
      where id = (p_part->'parceiro'->>'responsavel_id')::uuid and evento_id = p_evento_id;
      if not found or not public.categoria_elegivel(v_parceiro.idade, v_parceiro.casado, 'jovens') then
        perform public.erro_inscricao('responsavel_invalido', v_ctx);
      end if;
      v_papel := 'responsavel';
    end if;

    insert into public.participacoes (evento_id, brincadeira_id, categoria) values (p_evento_id, b.id, b.categoria) returning id into v_part_id;
    insert into public.participantes (participacao_id, brincadeira_id, inscrito_id, evento_id, papel) values
      (v_part_id, b.id, v_filho.id, p_evento_id, 'filho'),
      (v_part_id, b.id, v_parceiro.id, p_evento_id, v_papel);
  else
    perform public.erro_inscricao('tipo_invalido', v_ctx);
  end if;
exception when unique_violation then
  perform public.erro_inscricao('parceiro_ocupado', v_ctx || jsonb_build_object('ref', coalesce(p_part->>'filho', p_part->>'pessoa', 'principal')));
end;
$$;
