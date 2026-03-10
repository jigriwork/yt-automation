create table if not exists public.publish_packages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  topic_job_id uuid not null references public.topic_jobs(id) on delete cascade,
  script_id uuid not null unique references public.scripts(id) on delete cascade,
  script_score_id uuid not null references public.script_scores(id) on delete cascade,
  metadata_job_id uuid not null references public.metadata_jobs(id) on delete cascade,
  publish_eligible boolean not null,
  ineligibility_reason text,
  package_payload jsonb not null,
  artifact_plan jsonb not null,
  generated_topic_at timestamptz not null,
  generated_script_at timestamptz not null,
  scored_at timestamptz not null,
  generated_metadata_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists publish_packages_set_updated_at on public.publish_packages;

create trigger publish_packages_set_updated_at
before update on public.publish_packages
for each row execute procedure public.set_updated_at();

alter table public.publish_packages enable row level security;

drop policy if exists owner_full_access_publish_packages on public.publish_packages;

create policy owner_full_access_publish_packages
on public.publish_packages for all
using (public.is_owner()) with check (public.is_owner());

create index if not exists idx_publish_packages_channel_created
  on public.publish_packages(channel_id, created_at desc);

alter table public.publish_jobs
  add column if not exists publish_package_id uuid references public.publish_packages(id) on delete cascade,
  add column if not exists provider_name text,
  add column if not exists provider_response_id text,
  add column if not exists upload_result jsonb,
  add column if not exists scheduled_publish_time timestamptz,
  add column if not exists last_retry_at timestamptz;

update public.publish_jobs pj
set publish_package_id = pp.id
from public.publish_packages pp
where pp.script_id = pj.script_id
  and pj.publish_package_id is null;

create unique index if not exists idx_publish_jobs_publish_package_unique
  on public.publish_jobs(publish_package_id)
  where publish_package_id is not null;

create index if not exists idx_publish_jobs_status_created
  on public.publish_jobs(status, created_at desc);

create index if not exists idx_publish_jobs_dead_letter
  on public.publish_jobs(status, next_retry_at)
  where status in ('dead_letter', 'failed', 'blocked');
