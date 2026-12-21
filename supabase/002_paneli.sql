-- Shoku – paneli (version 2)
-- Para se ta ekzekutosh: ndrysho emailin në rreshtin e fundit me emailin tënd.

alter table businesses add column if not exists owner_email text;

-- Pronari hyn me email. Biznesi i tij njihet nga owner_email ose nga business_users.
create or replace function my_business_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select business_id from business_users where user_id = auth.uid()
  union
  select id from businesses where owner_email is not null and lower(owner_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- Emri i biznesit për ekranin e hyrjes (pa të dhëna të tjera)
create or replace function public_business(p_slug text) returns table (name text)
language sql stable security definer set search_path = public as $$
  select name from businesses where slug = p_slug
$$;
grant execute on function public_business(text) to anon, authenticated;

-- Pronari i Berberit Demo (ndrysho emailin):
update businesses set owner_email = 'EMAILI_YT@gmail.com' where slug = 'berberi-demo';
