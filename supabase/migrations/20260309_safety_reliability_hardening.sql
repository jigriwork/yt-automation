alter type publish_status add value if not exists 'dead_letter';

alter table public.publish_jobs
  add column if not exists retry_count int not null default 0,
  add column if not exists next_retry_at timestamptz,
  add column if not exists claimed_at timestamptz,
  add column if not exists claimed_by text;

alter table public.publish_jobs
  add constraint publish_jobs_retry_count_non_negative
  check (retry_count >= 0);

alter table public.channel_settings
  add constraint channel_settings_quality_threshold_range
  check (quality_threshold >= 0 and quality_threshold <= 1),
  add constraint channel_settings_posting_frequency_positive
  check (posting_frequency_per_day >= 1 and posting_frequency_per_day <= 24);

create index if not exists idx_publish_jobs_queue_claim
  on public.publish_jobs(status, scheduled_for, next_retry_at);

create index if not exists idx_publish_jobs_channel_scheduled
  on public.publish_jobs(channel_id, scheduled_for);

create index if not exists idx_topic_jobs_channel_created
  on public.topic_jobs(channel_id, created_at desc);

create index if not exists idx_scripts_channel_created
  on public.scripts(channel_id, created_at desc);

create or replace function public.claim_next_publish_job(worker_id text default 'scheduler')
returns setof public.publish_jobs
language plpgsql
security definer
as $$
begin
  return query
  with candidate as (
    select pj.id
    from public.publish_jobs pj
    where pj.status = 'queued'
      and (pj.next_retry_at is null or pj.next_retry_at <= now())
      and pj.scheduled_for <= now()
    order by pj.scheduled_for asc
    for update skip locked
    limit 1
  )
  update public.publish_jobs pj
  set status = 'processing',
      claimed_at = now(),
      claimed_by = worker_id,
      updated_at = now()
  from candidate c
  where pj.id = c.id
  returning pj.*;
end;
$$;

grant execute on function public.claim_next_publish_job(text) to service_role;
