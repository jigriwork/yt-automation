insert into public.channels (slug, name, niche, language, is_active, auto_publish)
values
  ('islamic-stories-lessons-hi-ur', 'Islamic Stories / Lessons', 'islamic_stories_lessons', 'Hindi/Urdu', true, true),
  ('curiosity-mystery-facts-hi-ur', 'Curiosity / Mystery / Facts', 'curiosity_mystery_facts', 'Hindi/Urdu', true, true)
on conflict (slug) do update
set
  name = excluded.name,
  niche = excluded.niche,
  language = excluded.language,
  is_active = excluded.is_active,
  auto_publish = excluded.auto_publish;

insert into public.channel_settings (channel_id, quality_threshold, posting_frequency_per_day, default_script_style, default_video_style, timezone)
select c.id, 0.780, 2, 'storytelling_emotional', 'faceless_animated_broll', 'Asia/Kolkata'
from public.channels c
where c.slug = 'islamic-stories-lessons-hi-ur'
on conflict (channel_id) do update
set
  quality_threshold = excluded.quality_threshold,
  posting_frequency_per_day = excluded.posting_frequency_per_day,
  default_script_style = excluded.default_script_style,
  default_video_style = excluded.default_video_style,
  timezone = excluded.timezone,
  prompt_profile = 'islamic_stories_lessons';

insert into public.channel_settings (channel_id, quality_threshold, posting_frequency_per_day, default_script_style, default_video_style, timezone)
select c.id, 0.760, 3, 'high_retention_fact_drop', 'dynamic_motion_graphics', 'Asia/Kolkata'
from public.channels c
where c.slug = 'curiosity-mystery-facts-hi-ur'
on conflict (channel_id) do update
set
  quality_threshold = excluded.quality_threshold,
  posting_frequency_per_day = excluded.posting_frequency_per_day,
  default_script_style = excluded.default_script_style,
  default_video_style = excluded.default_video_style,
  timezone = excluded.timezone,
  prompt_profile = 'curiosity_mystery_facts';

insert into public.content_buckets (channel_id, name, description, priority, is_active)
select c.id, x.name, x.description, x.priority, true
from public.channels c
join (
  values
    ('islamic-stories-lessons-hi-ur', 'Prophet Stories', 'Narratives from Islamic tradition', 90),
    ('islamic-stories-lessons-hi-ur', 'Daily Lessons', 'Short practical lessons for life', 80),
    ('curiosity-mystery-facts-hi-ur', 'Mystery Cases', 'Unknown events and mysteries', 90),
    ('curiosity-mystery-facts-hi-ur', 'Mind-blowing Facts', 'High curiosity fact content', 85)
) as x(slug, name, description, priority)
on c.slug = x.slug
on conflict (channel_id, name) do update
set
  description = excluded.description,
  priority = excluded.priority,
  is_active = excluded.is_active;

insert into public.system_settings (key, value_json)
values
  ('global_publish_enabled', 'true'::jsonb),
  ('default_quality_threshold', '0.75'::jsonb),
  ('active_text_provider', '"mock"'::jsonb),
  ('active_youtube_provider', '"mock"'::jsonb)
on conflict (key) do update
set value_json = excluded.value_json;
