-- Executar com psql, em um banco Supabase descartável com a migração aplicada.
-- Dois IDs sintéticos sem senha, sem e-mail e sem sessão real.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id) values
 ('e8100000-0000-4000-a000-000000000001'),
 ('e8100000-0000-4000-a000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'e8100000-0000-4000-a000-000000000001', true);
insert into public.fono_demo_workspaces (revision,payload)
 values (1,'{"patients":[],"visits":[],"notes":[]}');
do $$
begin
 if (select count(*) from public.fono_demo_workspaces) <> 1 then
   raise exception 'A não consegue ler sua linha';
 end if;
end $$;

select set_config('request.jwt.claim.sub', 'e8100000-0000-4000-a000-000000000002', true);
do $$
begin
 if exists(select 1 from public.fono_demo_workspaces) then raise exception 'B leu A'; end if;
 update public.fono_demo_workspaces set revision=2;
 if found then raise exception 'B alterou A'; end if;
 begin
   insert into public.fono_demo_workspaces (owner_id,revision,payload)
     values ('e8100000-0000-4000-a000-000000000001',1,'{"patients":[],"visits":[],"notes":[]}');
   raise exception 'B definiu titular explícito';
 exception when insufficient_privilege then null;
 end;
end $$;
insert into public.fono_demo_workspaces (revision,payload)
 values (1,'{"patients":[],"visits":[],"notes":[]}');
do $$
begin
 update public.fono_demo_workspaces set revision=2 where revision=1;
 if not found then raise exception 'B não alterou a própria linha'; end if;
 update public.fono_demo_workspaces set revision=2 where revision=1;
 if found then raise exception 'Versão obsoleta foi aceita'; end if;
 begin
   delete from public.fono_demo_workspaces;
   raise exception 'Exclusão permitida';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claim.sub', 'e8100000-0000-4000-a000-000000000001', true);
do $$
begin
 if (select count(*) from public.fono_demo_workspaces) <> 1
    or (select revision from public.fono_demo_workspaces) <> 1 then
   raise exception 'Registro de A alterado';
 end if;
end $$;
set local role anon;
do $$
begin
 begin
   perform 1 from public.fono_demo_workspaces;
   raise exception 'Leitura anônima permitida';
 exception when insufficient_privilege then null;
 end;
 begin
   insert into public.fono_demo_workspaces (revision,payload)
     values (1,'{"patients":[],"visits":[],"notes":[]}');
   raise exception 'Escrita anônima permitida';
 exception when insufficient_privilege then null;
 end;
end $$;
rollback;
