export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export type Database = {
    public: {
        Tables: {
            users: {
                Row: {
                    id: string;
                    auth_user_id: string;
                    email: string;
                    role: "owner" | "service";
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    auth_user_id: string;
                    email: string;
                    role?: "owner" | "service";
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
            };
            channels: {
                Row: {
                    id: string;
                    slug: string;
                    name: string;
                    niche: string;
                    language: string;
                    is_active: boolean;
                    auto_publish: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    slug: string;
                    name: string;
                    niche: string;
                    language: string;
                    is_active?: boolean;
                    auto_publish?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["channels"]["Insert"]>;
            };
            channel_settings: {
                Row: {
                    id: string;
                    channel_id: string;
                    quality_threshold: number;
                    posting_frequency_per_day: number;
                    default_script_style: string;
                    default_video_style: string;
                    prompt_profile: string | null;
                    timezone: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    channel_id: string;
                    quality_threshold?: number;
                    posting_frequency_per_day?: number;
                    default_script_style?: string;
                    default_video_style?: string;
                    prompt_profile?: string | null;
                    timezone?: string;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["channel_settings"]["Insert"]>;
            };
            content_buckets: {
                Row: {
                    id: string;
                    channel_id: string;
                    name: string;
                    description: string | null;
                    priority: number;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    channel_id: string;
                    name: string;
                    description?: string | null;
                    priority?: number;
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["content_buckets"]["Insert"]>;
            };
            topic_jobs: {
                Row: {
                    id: string;
                    channel_id: string;
                    content_bucket_id: string | null;
                    topic_title: string;
                    topic_brief: string;
                    status: "queued" | "generated" | "failed";
                    source_provider: string | null;
                    provider_response: Json | null;
                    error_reason: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    channel_id: string;
                    content_bucket_id?: string | null;
                    topic_title: string;
                    topic_brief: string;
                    status?: "queued" | "generated" | "failed";
                    source_provider?: string | null;
                    provider_response?: Json | null;
                    error_reason?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["topic_jobs"]["Insert"]>;
            };
            scripts: {
                Row: {
                    id: string;
                    topic_job_id: string;
                    channel_id: string;
                    script_text: string;
                    language: string;
                    status: "generated" | "scored" | "blocked" | "approved";
                    source_provider: string | null;
                    error_reason: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    topic_job_id: string;
                    channel_id: string;
                    script_text: string;
                    language: string;
                    status?: "generated" | "scored" | "blocked" | "approved";
                    source_provider?: string | null;
                    error_reason?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["scripts"]["Insert"]>;
            };
            script_scores: {
                Row: {
                    id: string;
                    script_id: string;
                    score_total: number;
                    score_hook: number;
                    score_retention: number;
                    score_safety: number;
                    score_cta: number;
                    passed: boolean;
                    score_details: Json | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    script_id: string;
                    score_total: number;
                    score_hook: number;
                    score_retention: number;
                    score_safety: number;
                    score_cta: number;
                    passed: boolean;
                    score_details?: Json | null;
                    created_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["script_scores"]["Insert"]>;
            };
            metadata_jobs: {
                Row: {
                    id: string;
                    script_id: string;
                    channel_id: string;
                    title: string;
                    description: string;
                    tags: string[];
                    status: "generated" | "failed";
                    source_provider: string | null;
                    error_reason: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    script_id: string;
                    channel_id: string;
                    title: string;
                    description: string;
                    tags: string[];
                    status?: "generated" | "failed";
                    source_provider?: string | null;
                    error_reason?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["metadata_jobs"]["Insert"]>;
            };
            publish_packages: {
                Row: {
                    id: string;
                    channel_id: string;
                    topic_job_id: string;
                    script_id: string;
                    script_score_id: string;
                    metadata_job_id: string;
                    publish_eligible: boolean;
                    ineligibility_reason: string | null;
                    package_payload: Json;
                    artifact_plan: Json;
                    generated_topic_at: string;
                    generated_script_at: string;
                    scored_at: string;
                    generated_metadata_at: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    channel_id: string;
                    topic_job_id: string;
                    script_id: string;
                    script_score_id: string;
                    metadata_job_id: string;
                    publish_eligible: boolean;
                    ineligibility_reason?: string | null;
                    package_payload: Json;
                    artifact_plan: Json;
                    generated_topic_at: string;
                    generated_script_at: string;
                    scored_at: string;
                    generated_metadata_at: string;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["publish_packages"]["Insert"]>;
            };
            publish_jobs: {
                Row: {
                    id: string;
                    channel_id: string;
                    script_id: string;
                    metadata_job_id: string;
                    publish_package_id: string | null;
                    status: "queued" | "processing" | "published" | "failed" | "blocked" | "dead_letter";
                    scheduled_for: string;
                    scheduled_publish_time: string | null;
                    published_at: string | null;
                    auto_approved: boolean;
                    provider_name: string | null;
                    provider_response_id: string | null;
                    youtube_video_id: string | null;
                    upload_response: Json | null;
                    upload_result: Json | null;
                    error_reason: string | null;
                    retry_count: number;
                    next_retry_at: string | null;
                    last_retry_at: string | null;
                    claimed_at: string | null;
                    claimed_by: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    channel_id: string;
                    script_id: string;
                    metadata_job_id: string;
                    publish_package_id?: string | null;
                    status?: "queued" | "processing" | "published" | "failed" | "blocked" | "dead_letter";
                    scheduled_for?: string;
                    scheduled_publish_time?: string | null;
                    published_at?: string | null;
                    auto_approved?: boolean;
                    provider_name?: string | null;
                    provider_response_id?: string | null;
                    youtube_video_id?: string | null;
                    upload_response?: Json | null;
                    upload_result?: Json | null;
                    error_reason?: string | null;
                    retry_count?: number;
                    next_retry_at?: string | null;
                    last_retry_at?: string | null;
                    claimed_at?: string | null;
                    claimed_by?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["publish_jobs"]["Insert"]>;
            };
            exception_logs: {
                Row: {
                    id: string;
                    scope: string;
                    ref_table: string | null;
                    ref_id: string | null;
                    severity: "info" | "warning" | "error" | "critical";
                    message: string;
                    payload: Json | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    scope: string;
                    ref_table?: string | null;
                    ref_id?: string | null;
                    severity?: "info" | "warning" | "error" | "critical";
                    message: string;
                    payload?: Json | null;
                    created_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["exception_logs"]["Insert"]>;
            };
            system_settings: {
                Row: {
                    key: string;
                    value_json: Json;
                    updated_at: string;
                };
                Insert: {
                    key: string;
                    value_json: Json;
                    updated_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["system_settings"]["Insert"]>;
            };
            audit_logs: {
                Row: {
                    id: string;
                    actor_user_id: string | null;
                    action: string;
                    target_table: string;
                    target_id: string | null;
                    context: Json | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    actor_user_id?: string | null;
                    action: string;
                    target_table: string;
                    target_id?: string | null;
                    context?: Json | null;
                    created_at?: string;
                };
                Update: Partial<Database["public"]["Tables"]["audit_logs"]["Insert"]>;
            };
        };
    };
};
