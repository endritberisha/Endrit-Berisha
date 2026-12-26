-- Cart Total – skenime me kredite (një plan i vetëm)
-- Ngjite te Supabase → SQL Editor → Run. (Mund ta ekzekutosh edhe nëse e ke ekzekutuar 004.)

create table if not exists cart_codes (
  code text primary key,
  plan text not null default 'plus',
  days int not null default 365,
  note text,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  device_id text,
  devices text[] not null default '{}',
  expires_at timestamptz
);
alter table cart_codes add column if not exists credits int not null default 200;
alter table cart_codes drop constraint if exists cart_codes_plan_check;
alter table cart_codes enable row level security;

-- Çdo telefon ka "kuletën" e vet me skenime. Telefoni i ri merr 20 falas.
create table if not exists cart_wallets (
  device_id text primary key,
  credits int not null default 20 check (credits >= 0),
  used int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table cart_wallets enable row level security;

-- Harxhon n skenime (n=0 vetëm kthen gjendjen, n negativ i kthen mbrapsht). Kthen gjendjen e re, ose -1 kur s'mjaftojnë.
create or replace function cart_spend(d text, n int) returns int language plpgsql security definer set search_path = public as $$
declare b int;
begin
  insert into cart_wallets(device_id) values (d) on conflict (device_id) do nothing;
  update cart_wallets set credits = credits - n, used = used + greatest(n,0), updated_at = now()
    where device_id = d and credits >= n returning credits into b;
  return coalesce(b, -1);
end $$;

-- Aktivizon një kod: shton kreditet në kuletën e telefonit. Kthen gjendjen e re, -1 kod i gabuar, -2 kod i përdorur.
create or replace function cart_redeem(c text, d text) returns int language plpgsql security definer set search_path = public as $$
declare r cart_codes%rowtype; b int;
begin
  select * into r from cart_codes where code = c for update;
  if not found then return -1; end if;
  if r.redeemed_at is not null then return -2; end if;
  update cart_codes set redeemed_at = now(), device_id = d, devices = array[d] where code = c;
  insert into cart_wallets(device_id, credits) values (d, 20 + r.credits)
    on conflict (device_id) do update set credits = cart_wallets.credits + r.credits, updated_at = now()
    returning credits into b;
  return b;
end $$;

-- Krijon kode me skenime. Shembull: select * from cart_codes_new(1, 200, 'Arben, transfer');
create or replace function cart_codes_new(n int, cr int default 200, nt text default null)
returns table(code text, credits int) language plpgsql as $$
declare c text; i int := 0;
begin
  while i < n loop
    c := upper(translate(replace(gen_random_uuid()::text,'-',''),'01','XY'));
    c := 'CT-' || substr(c,1,4) || '-' || substr(c,5,4);
    begin
      insert into cart_codes(code, plan, credits, note) values (c, 'kredite', cr, nt);
      code := c; credits := cr; return next; i := i + 1;
    exception when unique_violation then null;
    end;
  end loop;
end $$;

do $$ begin
  revoke all on function cart_spend(text,int) from public;
  revoke all on function cart_redeem(text,text) from public;
  revoke all on function cart_codes_new(int,int,text) from public;
  if exists (select 1 from pg_roles where rolname='anon') then
    execute 'revoke all on function cart_spend(text,int) from anon, authenticated';
    execute 'revoke all on function cart_redeem(text,text) from anon, authenticated';
    execute 'revoke all on function cart_codes_new(int,int,text) from anon, authenticated';
  end if;
end $$;

-- Shiko kodet: select code, credits, note, redeemed_at from cart_codes order by created_at desc;
