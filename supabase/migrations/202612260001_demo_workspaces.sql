begin;

-- Um documento pequeno por conta mantém consulta, paciente e evolução na mesma
-- unidade de isolamento. A primeira gravação cria a linha.
create table public.fono_demo_workspaces (
    owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
    revision integer not null check (revision > 0),
    payload jsonb not null check (
        jsonb_typeof(payload) = 'object'
        and payload ?& array['patients', 'visits', 'notes']
        and jsonb_typeof(payload->'patients') = 'array'
        and jsonb_typeof(payload->'visits') = 'array'
        and jsonb_typeof(payload->'notes') = 'array'
        and octet_length(payload::text) <= 262144
    )
);
alter table public.fono_demo_workspaces enable row level security;
alter table public.fono_demo_workspaces force row level security;
revoke all on public.fono_demo_workspaces from public, anon, authenticated;
grant select, insert (payload, revision), update (payload, revision)
    on public.fono_demo_workspaces to authenticated;

create policy read_own on public.fono_demo_workspaces for select to authenticated
    using (owner_id = (select auth.uid()));
create policy insert_own on public.fono_demo_workspaces for insert to authenticated
    with check (owner_id = (select auth.uid()));
create policy update_own on public.fono_demo_workspaces for update to authenticated
    using (owner_id = (select auth.uid()))
    with check (owner_id = (select auth.uid()));
commit;
