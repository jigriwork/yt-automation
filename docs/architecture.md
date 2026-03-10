# Backend Architecture

Pipeline flow:
1. Topic generation (`topic_jobs`)
2. Script generation (`scripts`)
3. Quality scoring (`script_scores`)
4. Metadata generation (`metadata_jobs`)
5. Publish queue + auto approval (`publish_jobs`)
6. Upload adapter execution

Safety:
- Failed items are blocked automatically
- Exception logs stored in `exception_logs`
- Global kill switch in `system_settings.global_publish_enabled`
