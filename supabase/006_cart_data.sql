-- Shoku – listat dhe blerjet ruhen në llogari
-- Ngjite te Supabase → SQL Editor → Run. Mund ta ekzekutosh edhe dy herë.

create table if not exists cart_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint cart_data_size check (octet_length(data::text) < 3000000)
);
alter table cart_data enable row level security;

-- Secili përdorues e sheh dhe e ndryshon vetëm rreshtin e vet.
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cart_data' and policyname='cart_data_own') then
    create policy cart_data_own on cart_data for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
  end if;
end $$;
revoke all on cart_data from anon;
grant select, insert, update, delete on cart_data to authenticated;
grant all on cart_data to service_role;

notify pgrst, 'reload schema';
