-- Shoku – databaza (version 1)
-- Ngjite krejt këtë te Supabase → SQL Editor → Run. Mund të ekzekutohet vetëm një herë.

create extension if not exists btree_gist;

-- Bizneset
create table businesses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,                 -- shoku.al/<slug>, p.sh. berberi-arti
  name text not null,
  owner_phone text,                          -- WhatsApp-i i pronarit, për kodin e hyrjes
  whatsapp_phone_number_id text unique,      -- ID e numrit te Meta (kur lidhet)
  address text,
  timezone text not null default 'Europe/Belgrade',
  slot_minutes int not null default 30,
  tone text,                                 -- p.sh. "vlla/bro në fillim" për berberë
  shoku_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Kush mund ta hapë panelin e biznesit
create table business_users (
  business_id uuid not null references businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','staff')),
  primary key (business_id, user_id)
);

-- Shërbimet dhe çmimet
create table services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  price numeric(8,2),
  duration_min int not null default 30,
  active boolean not null default true,
  sort int not null default 0
);

-- Orari i punës (0 = e diel … 6 = e shtunë). Një ditë pa rresht = mbyllur.
create table opening_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  opens time not null,
  closes time not null,
  break_start time,
  break_end time
);

-- Orë të bllokuara (pushim, s'është në lokal…)
create table blocks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);

-- Klientët e çdo biznesi
create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  phone text,
  name text,
  created_at timestamptz not null default now(),
  unique (business_id, phone)
);

-- Terminet
create table appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  customer_name text,
  service_id uuid references services(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  source text not null default 'ti' check (source in ('shoku','telefon','ti')),
  status text not null default 'booked' check (status in ('booked','cancelled','done','no_show')),
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Dy termine aktive nuk mund ta zënë të njëjtën kohë
  exclude using gist (business_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'booked')
);
create index on appointments (business_id, starts_at);

-- Bisedat në WhatsApp
create table conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  customer_phone text not null,
  status text not null default 'shoku' check (status in ('shoku','needs_owner','owner')),
  summary text,                              -- p.sh. "U shënua termin"
  last_message_at timestamptz not null default now(),
  unique (business_id, customer_phone)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  role text not null check (role in ('customer','shoku','owner')),
  body text not null,
  created_at timestamptz not null default now()
);
create index on messages (conversation_id, created_at);

-- "Mësoja Shokut": përgjigjet që i shton pronari
create table knowledge (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);

-- Siguria: çdo biznes sheh vetëm të dhënat e veta.
-- Serveri (Netlify) përdor çelësin service_role dhe s'kalon nga këto rregulla.
create or replace function my_business_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select business_id from business_users where user_id = auth.uid()
$$;

alter table businesses enable row level security;
alter table business_users enable row level security;
alter table services enable row level security;
alter table opening_hours enable row level security;
alter table blocks enable row level security;
alter table customers enable row level security;
alter table appointments enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table knowledge enable row level security;

create policy "own business" on businesses for all
  using (id in (select my_business_ids())) with check (id in (select my_business_ids()));
create policy "own membership" on business_users for select
  using (user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['services','opening_hours','blocks','customers','appointments','conversations','messages','knowledge'] loop
    execute format('create policy "own rows" on %I for all using (business_id in (select my_business_ids())) with check (business_id in (select my_business_ids()))', t);
  end loop;
end $$;

-- Biznesi demo: Berberi Demo
with b as (
  insert into businesses (slug, name, address, tone)
  values ('berberi-demo', 'Berberi Demo', 'Rruga Demo 1, Prishtinë', 'Berber: mund të përdorë "vlla", "njeri", "bro" në fillim të mesazhit.')
  returning id
), s as (
  insert into services (business_id, name, price, duration_min, sort)
  select id, x.name, x.price, 30, x.sort from b,
    (values ('Qethje',5,1),('Mjekër',3,2),('Qethje dhe mjekër',8,3),('Larje',2,4)) as x(name,price,sort)
  returning 1
)
insert into opening_hours (business_id, weekday, opens, closes, break_start, break_end)
select id, d, '09:00', '19:00', '13:00', '13:30' from b, generate_series(1,6) d;
