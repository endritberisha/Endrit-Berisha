-- Shoku – WhatsApp (version 3)
-- Ngjite te Supabase → SQL Editor → Run.

-- Çdo mesazh nga Meta ruhet vetëm një herë (Meta ndonjëherë e dërgon dy herë)
alter table messages add column if not exists wa_message_id text unique;

-- Kur pronari shkruan vetë nga WhatsApp Business, Shoku hesht deri në këtë kohë
alter table conversations add column if not exists owner_until timestamptz;

-- Numri test i Metës lidhet me Berberin Demo, që ta provojmë Shokun në WhatsApp
update businesses set whatsapp_phone_number_id = '1495609976973352' where slug = 'berberi-demo';
