-- Shoku – pagesat me Paysera
-- Ngjite te Supabase → SQL Editor → Run. Mund ta ekzekutosh edhe dy herë.

create table if not exists cart_orders (
  ref text primary key,                       -- numri ynë i porosisë
  user_id text not null,
  pack text not null,
  credits int not null check (credits > 0),
  cents int not null check (cents > 0),       -- çmimi në cent
  paysera_id text unique,                     -- numri i porosisë te Paysera
  test boolean not null default false,
  status text not null default 'new' check (status in ('new','paid','canceled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists cart_orders_user on cart_orders(user_id, created_at desc);
alter table cart_orders enable row level security;   -- pa rregulla: e lexon vetëm serveri
revoke all on cart_orders from anon, authenticated;
grant all on cart_orders to service_role;

-- Shënon porosinë si të paguar dhe i shton skenimet VETËM një herë, sado herë të thirret. Kthen gjendjen, ose -1.
create or replace function cart_paid(r text) returns int language plpgsql security definer set search_path = public as $$
declare o cart_orders%rowtype; k text; b int;
begin
  select * into o from cart_orders where ref = r for update;
  if not found then return -1; end if;
  k := 'u:' || o.user_id;
  if o.status <> 'paid' then
    update cart_orders set status = 'paid', paid_at = now() where ref = r;
    insert into cart_wallets(device_id, credits, bought) values (k, o.credits, o.credits)
      on conflict (device_id) do update set credits = cart_wallets.credits + o.credits, bought = cart_wallets.bought + o.credits, updated_at = now();
  end if;
  select credits into b from cart_wallets where device_id = k;
  return coalesce(b, 0);
end $$;
revoke all on function cart_paid(text) from public, anon, authenticated;
grant execute on function cart_paid(text) to service_role;

notify pgrst, 'reload schema';

-- Shiko pagesat: select ref, pack, cents, status, test, paid_at from cart_orders order by created_at desc;
