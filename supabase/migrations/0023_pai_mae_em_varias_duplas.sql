-- Pai e mãe podem formar mais de uma dupla na mesma brincadeira de pais e filhos
-- (3 filhos e 2 adultos: um deles corre duas vezes).
-- Continuam únicos por brincadeira: o filho, o responsável jovem e quem participa
-- nas demais categorias (papéis 'pessoa' e 'conjuge').

alter table public.participantes drop constraint participantes_brincadeira_id_inscrito_id_key;

create unique index participantes_vaga_unica
  on public.participantes (brincadeira_id, inscrito_id)
  where papel <> 'pai'::public.papel_participante
    and papel <> 'mae'::public.papel_participante;
