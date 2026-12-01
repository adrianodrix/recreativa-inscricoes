-- Pai ou mãe sozinho também cadastra filhos e forma dupla em pais e filhos.
-- Só o cônjuge continua exigindo casamento; o resto de criar_inscricao é o da 0007.

create or replace function public.criar_inscricao(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.eventos;
  v_total integer;
  v_pessoas integer;
  v_principal jsonb := p->'principal';
  v_tem_conjuge boolean := jsonb_typeof(p->'conjuge') = 'object';
  v_filhos jsonb := coalesce(p->'filhos', '[]'::jsonb);
  v_participacoes jsonb := coalesce(p->'participacoes', '[]'::jsonb);
  v_ids jsonb;
  v_principal_id uuid;
  v_id uuid;
  v_idade smallint;
  v_casado boolean := coalesce((v_principal->>'casado')::boolean, false);
  v_item jsonb;
  v_ref text;
  v_idx integer := 0;
begin
  select * into e from public.eventos where id = (p->>'evento_id')::uuid for update;
  if not found then perform public.erro_inscricao('evento_invalido'); end if;

  v_total := (select count(*) from public.inscritos where evento_id = e.id);
  if public.motivo_fechado(e, v_total) is not null then
    perform public.erro_inscricao('inscricoes_fechadas', jsonb_build_object('motivo', public.motivo_fechado(e, v_total)));
  end if;

  v_pessoas := 1 + (case when v_tem_conjuge then 1 else 0 end) + jsonb_array_length(v_filhos);
  if v_total + v_pessoas > e.limite_inscritos then
    perform public.erro_inscricao('limite_evento', jsonb_build_object('vagas', e.limite_inscritos - v_total));
  end if;

  if jsonb_array_length(v_participacoes) > 0 and coalesce(v_principal->>'whatsapp', '') = '' then
    perform public.erro_inscricao('whatsapp_obrigatorio');
  end if;
  if v_principal->>'whatsapp' is not null and v_principal->>'whatsapp' !~ '^55\d{10,11}$' then
    perform public.erro_inscricao('whatsapp_invalido');
  end if;

  v_principal_id := public.inserir_pessoa(e, v_principal, 'principal', null, 'principal');
  v_ids := jsonb_build_object('principal', v_principal_id);
  select idade into v_idade from public.inscritos where id = v_principal_id;
  if v_casado and v_idade <= 18 then perform public.erro_inscricao('casado_menor'); end if;
  if v_tem_conjuge and not v_casado then
    perform public.erro_inscricao('dependentes_sem_casamento');
  end if;

  if v_tem_conjuge then
    v_id := public.inserir_pessoa(e, (p->'conjuge') || '{"casado": true}'::jsonb, 'conjuge', v_principal_id, 'conjuge');
    v_ids := v_ids || jsonb_build_object('conjuge', v_id);
  end if;

  for v_item in select * from jsonb_array_elements(v_filhos) loop
    v_idx := v_idx + 1;
    v_ref := coalesce(v_item->>'ref', 'filho:' || v_idx);
    v_id := public.inserir_pessoa(e, v_item, 'filho', v_principal_id, v_ref);
    select idade into v_idade from public.inscritos where id = v_id;
    if v_idade >= 18 then perform public.erro_inscricao('filho_maior', jsonb_build_object('ref', v_ref)); end if;
    v_ids := v_ids || jsonb_build_object(v_ref, v_id);
  end loop;

  perform public.registrar_colaboracao(e.id, v_principal_id, v_principal->>'comida', 'principal');
  if v_tem_conjuge then
    perform public.registrar_colaboracao(e.id, (v_ids->>'conjuge')::uuid, p->'conjuge'->>'comida', 'conjuge');
  end if;
  v_idx := 0;
  for v_item in select * from jsonb_array_elements(v_filhos) loop
    v_idx := v_idx + 1;
    v_ref := coalesce(v_item->>'ref', 'filho:' || v_idx);
    perform public.registrar_colaboracao(e.id, (v_ids->>v_ref)::uuid, v_item->>'comida', v_ref);
  end loop;

  for v_item in select * from jsonb_array_elements(v_participacoes) loop
    perform public.registrar_participacao(e.id, v_item, v_ids);
  end loop;

  return jsonb_build_object('inscrito_id', v_principal_id, 'ids', v_ids);
end;
$$;
