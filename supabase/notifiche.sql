-- Notifiche per i datori di lavoro. Da eseguire in Supabase > SQL Editor.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.notifications
  add column if not exists title text,
  add column if not exists body text,
  add column if not exists type text,
  add column if not exists read boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

-- ognuno vede e aggiorna solo le proprie notifiche
alter table public.notifications enable row level security;
drop policy if exists "leggo le mie notifiche" on public.notifications;
create policy "leggo le mie notifiche" on public.notifications
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "aggiorno le mie notifiche" on public.notifications;
create policy "aggiorno le mie notifiche" on public.notifications
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- a ogni nuova candidatura il database avvisa il datore
create or replace function public.notify_employer_on_application()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, title, body, type)
  select j.employer_id, 'Nuova candidatura', 'Nuovo candidato per ' || j.role, 'application'
  from public.jobs j
  where j.id = new.job_id and j.employer_id is not null;
  return new;
end $$;

drop trigger if exists on_application_notify on public.applications;
create trigger on_application_notify
  after insert on public.applications
  for each row execute function public.notify_employer_on_application();

-- aggiornamenti in tempo reale
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
