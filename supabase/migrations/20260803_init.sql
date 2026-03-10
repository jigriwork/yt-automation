create extension if not exists pgcrypto;

create type user_role as enum ('owner', 'service');
create type topic_status as enum ('queued', 'generated', 'failed');
create type script_status as enum ('generated', 'scored', 'blocked', 'approved');
create type metadata_status as enum ('generated', 'failed');
create type publish_status as enum ('queued', 'processing', 'published', 'failed', 'blocked');
create type log_severity as enum ('info', 'warning', 'error', 'critical');

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  role user_role not null default 'owner',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  niche text not null,
  language text not null,
  is_active boolean not null default true,
  auto_publish boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.channel_settings (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null unique references public.channels(id) on delete cascade,
  quality_threshold numeric(4,3) not null default 0.750,
  posting_frequency_per_day int not null default 2,
  default_script_style text not null default 'short_story_hook_first',
  default_video_style text not null default 'faceless_animated_broll',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_buckets (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  name text not null,
  description text,
  priority int not null default 50,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(channel_id, name)
);

create table if not exists public.topic_jobs (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  content_bucket_id uuid references public.content_buckets(id) on delete set null,
  topic_title text not null,
  topic_brief text not null,
  status topic_status not null default 'queued',
  source_provider text,
  provider_response jsonb,
  error_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  topic_job_id uuid not null unique references public.topic_jobs(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  script_text text not null,
  language text not null,
  status script_status not null default 'generated',
  source_provider text,
  error_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.script_scores (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null unique references public.scripts(id) on delete cascade,
  score_total numeric(4,3) not null,
  score_hook numeric(4,3) not null,
  score_retention numeric(4,3) not null,
  score_safety numeric(4,3) not null,
  score_cta numeric(4,3) not null,
  passed boolean not null,
  score_details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.metadata_jobs (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null unique references public.scripts(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  title text not null,
  description text not null,
  tags text[] not null default '{}',
  status metadata_status not null default 'generated',
  source_provider text,
  error_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.publish_jobs (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  script_id uuid not null unique references public.scripts(id) on delete cascade,
  metadata_job_id uuid not null references public.metadata_jobs(id) on delete cascade,
  status publish_status not null default 'queued',
  scheduled_for timestamptz not null default now(),
  published_at timestamptz,
  auto_approved boolean not null default true,
  youtube_video_id text,
  upload_response jsonb,
  error_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exception_logs (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  ref_table text,
  ref_id uuid,
  severity log_severity not null default 'error',
  message text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  key text primary key,
  value_json jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id uuid,
  context jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_set_updated_at before update on public.users for each row execute procedure public.set_updated_at();
create trigger channels_set_updated_at before update on public.channels for each row execute procedure public.set_updated_at();
create trigger channel_settings_set_updated_at before update on public.channel_settings for each row execute procedure public.set_updated_at();
create trigger content_buckets_set_updated_at before update on public.content_buckets for each row execute procedure public.set_updated_at();
create trigger topic_jobs_set_updated_at before update on public.topic_jobs for each row execute procedure public.set_updated_at();
create trigger scripts_set_updated_at before update on public.scripts for each row execute procedure public.set_updated_at();
create trigger metadata_jobs_set_updated_at before update on public.metadata_jobs for each row execute procedure public.set_updated_at();
create trigger publish_jobs_set_updated_at before update on public.publish_jobs for each row execute procedure public.set_updated_at();

create or replace function public.is_owner()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.users u
    where u.auth_user_id = auth.uid()
      and u.role = 'owner'
      and u.is_active = true
  );
$$;

alter table public.users enable row level security;
alter table public.channels enable row level security;
alter table public.channel_settings enable row level security;
alter table public.content_buckets enable row level security;
alter table public.topic_jobs enable row level security;
alter table public.scripts enable row level security;
alter table public.script_scores enable row level security;
alter table public.metadata_jobs enable row level security;
alter table public.publish_jobs enable row level security;
alter table public.exception_logs enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy owner_full_access_users on public.users for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_channels on public.channels for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_channel_settings on public.channel_settings for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_content_buckets on public.content_buckets for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_topic_jobs on public.topic_jobs for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_scripts on public.scripts for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_script_scores on public.script_scores for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_metadata_jobs on public.metadata_jobs for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_publish_jobs on public.publish_jobs for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_exception_logs on public.exception_logs for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_system_settings on public.system_settings for all using (public.is_owner()) with check (public.is_owner());
create policy owner_full_access_audit_logs on public.audit_logs for all using (public.is_owner()) with check (public.is_owner());
