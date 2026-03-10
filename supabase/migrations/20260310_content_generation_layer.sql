alter table public.channel_settings
  add column if not exists prompt_profile text;

comment on column public.channel_settings.prompt_profile is
'Optional prompt profile override. Supported values: islamic_stories_lessons, curiosity_mystery_facts';
