-- Shoku – statistikat e faqes (vizita, faqe, kohë). Pa cookies, pa IP të ruajtur.
-- Ngjite te Supabase → SQL Editor → Run. Mund ta ekzekutosh edhe dy herë.

create table if not exists web_visits (
  id bigint generated always as identity primary key,
  visitor text not null,                 -- kod i koduar që ndryshon çdo ditë; s'tregon kush është
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  views int not null default 0,
  source text, device text, country text
);
create index if not exists web_visits_v on web_visits(visitor, last_at desc);
create index if not exists web_visits_t on web_visits(started_at);
create table if not exists web_pages (day date not null, page text not null, n int not null default 0, primary key (day, page));
alter table web_visits enable row level security;
alter table web_pages enable row level security;
revoke all on web_visits, web_pages from anon, authenticated;
grant all on web_visits, web_pages to service_role;

-- p = faqja që u hap; null = vetëm "ende këtu" (për kohën). Vizitë e re pas 30 minutash pa lëvizje.
create or replace function web_hit(v text, p text, src text, dev text, ctry text) returns void language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  perform pg_advisory_xact_lock(hashtext(v));
  select id into i from web_visits where visitor = v and last_at > now() - interval '30 minutes' order by last_at desc limit 1;
  if i is null then
    if p is null then return; end if;
    insert into web_visits(visitor, views, source, device, country) values (v, 1, src, dev, ctry);
  else
    update web_visits set last_at = now(), views = views + (p is not null)::int where id = i;
  end if;
  if p is not null then
    insert into web_pages(day, page, n) values ((now() at time zone 'Europe/Belgrade')::date, p, 1)
      on conflict (day, page) do update set n = web_pages.n + 1;
  end if;
end $$;

-- d = sa ditë (1 = sot, sipas orëve)
create or replace function web_stats(d int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare tz text := 'Europe/Belgrade'; dt date := (now() at time zone tz)::date; a timestamptz; b timestamptz; pa timestamptz; pb timestamptz; r jsonb;
begin
  d := least(greatest(d, 1), 365);
  a := (dt - (d - 1))::timestamp at time zone tz; b := now(); pa := a - make_interval(days => d); pb := b - make_interval(days => d);
  with x as (select *, extract(epoch from last_at - started_at) s, views <= 1 and last_at - started_at < interval '10 seconds' bo,
      case when d = 1 then date_trunc('hour', started_at at time zone tz) else date_trunc('day', started_at at time zone tz) end g
    from web_visits where started_at >= pa),
  cur as (select * from x where started_at >= a), prv as (select * from x where started_at < pb),
  slots as (select generate_series(a at time zone tz, date_trunc(case when d = 1 then 'hour' else 'day' end, now() at time zone tz), case when d = 1 then interval '1 hour' else interval '1 day' end) g)
  select jsonb_build_object(
    'now', (select t from (select count(distinct visitor) visitors, count(*) visits, coalesce(sum(views),0) views, avg(bo::int) bounce, avg(s) secs from cur) t),
    'prev', (select t from (select count(distinct visitor) visitors, count(*) visits, coalesce(sum(views),0) views, avg(bo::int) bounce, avg(s) secs from prv) t),
    'series', (select jsonb_agg(t order by t.g) from (select slots.g, count(distinct visitor) visitors, count(cur.id) visits, coalesce(sum(views),0) views, avg(bo::int) bounce, avg(s) secs from slots left join cur using (g) group by slots.g) t),
    'pages', (select coalesce(jsonb_agg(t), '[]') from (select page k, sum(n) n from web_pages where day > dt - d group by 1 order by 2 desc limit 8) t),
    'sources', (select coalesce(jsonb_agg(t), '[]') from (select coalesce(source,'Direkt') k, count(*) n from cur group by 1 order by 2 desc limit 8) t),
    'devices', (select coalesce(jsonb_agg(t), '[]') from (select coalesce(device,'Tjetër') k, count(*) n from cur group by 1 order by 2 desc limit 6) t),
    'countries', (select coalesce(jsonb_agg(t), '[]') from (select coalesce(country,'?') k, count(*) n from cur group by 1 order by 2 desc limit 8) t),
    'accounts', (select count(*) from auth.users where created_at >= a), 'accounts_all', (select count(*) from auth.users),
    'sales', (select count(*) from cart_orders where status = 'paid' and not test and paid_at >= a),
    'cents', (select coalesce(sum(cents),0) from cart_orders where status = 'paid' and not test and paid_at >= a),
    'scans_all', (select coalesce(sum(used),0) from cart_wallets),
    'since', (select min(started_at) from web_visits)) into r;
  return r;
end $$;
revoke all on function web_hit(text,text,text,text,text) from public, anon, authenticated;
revoke all on function web_stats(int) from public, anon, authenticated;
grant execute on function web_hit(text,text,text,text,text), web_stats(int) to service_role;
notify pgrst, 'reload schema';
