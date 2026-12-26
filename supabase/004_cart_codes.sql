-- Cart Total – kodet e aktivizimit (Plus / Familja)
-- Ngjite te Supabase → SQL Editor → Run.

create table if not exists cart_codes (
  code text primary key,
  plan text not null default 'plus' check (plan in ('plus','familja')),
  days int not null default 365,
  note text,                         -- p.sh. emri i blerësit ose si pagoi
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  device_id text,
  devices text[] not null default '{}',  -- Familja: deri në 5 telefona
  expires_at timestamptz
);
alter table cart_codes enable row level security;  -- askush s'i lexon nga jashtë; vetëm serveri

-- Krijon kode të reja. Shembull: select * from cart_new_codes(5, 'plus', 365, 'Arben, transfer');
create or replace function cart_new_codes(n int, p text default 'plus', d int default 365, nt text default null)
returns table(code text, plan text, days int) language plpgsql as $$
declare c text; i int := 0;
begin
  while i < n loop
    c := upper(translate(replace(gen_random_uuid()::text,'-',''),'01','XY'));
    c := 'CT-' || substr(c,1,4) || '-' || substr(c,5,4);
    begin
      insert into cart_codes(code, plan, days, note) values (c, p, d, nt);
      code := c; plan := p; days := d; return next; i := i + 1;
    exception when unique_violation then null;
    end;
  end loop;
end $$;
revoke all on function cart_new_codes(int,text,int,text) from public, anon, authenticated;

-- Shiko kodet: select code, plan, note, redeemed_at, expires_at from cart_codes order by created_at desc;
