export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      audit_chain_heads: {
        Row: {
          event_count: number
          head_event_id: string | null
          head_hash: string
          tenant_id: string | null
          tenant_key: string
          updated_at: string
        }
        Insert: {
          event_count?: number
          head_event_id?: string | null
          head_hash: string
          tenant_id?: string | null
          tenant_key: string
          updated_at?: string
        }
        Update: {
          event_count?: number
          head_event_id?: string | null
          head_hash?: string
          tenant_id?: string | null
          tenant_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_chain_heads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_auth_user_id: string | null
          actor_display_name_snapshot: string | null
          actor_permissions_snapshot: Json
          actor_roles_snapshot: Json
          actor_type: Database["public"]["Enums"]["audit_actor_type"]
          actor_user_id: string | null
          after_json: Json
          audit_model_version: number
          authorization_model_version: number
          before_json: Json
          causation_id: string | null
          change_summary: string | null
          client_ip_hash: string | null
          correlation_id: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["audit_event_category"]
          event_hash: string
          event_type: string
          facility_id: string | null
          id: string
          metadata: Json
          occurred_at: string
          outcome: Database["public"]["Enums"]["audit_outcome"]
          previous_hash: string
          recorded_at: string
          request_id: string | null
          request_method: string | null
          request_route: string | null
          resource_id: string | null
          resource_name_snapshot: string | null
          resource_type: string | null
          session_hash: string | null
          severity: Database["public"]["Enums"]["audit_severity"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          user_agent_summary: string | null
        }
        Insert: {
          action: string
          actor_auth_user_id?: string | null
          actor_display_name_snapshot?: string | null
          actor_permissions_snapshot?: Json
          actor_roles_snapshot?: Json
          actor_type?: Database["public"]["Enums"]["audit_actor_type"]
          actor_user_id?: string | null
          after_json?: Json
          audit_model_version: number
          authorization_model_version: number
          before_json?: Json
          causation_id?: string | null
          change_summary?: string | null
          client_ip_hash?: string | null
          correlation_id?: string | null
          department_id?: string | null
          event_category: Database["public"]["Enums"]["audit_event_category"]
          event_hash: string
          event_type: string
          facility_id?: string | null
          id?: string
          metadata?: Json
          occurred_at?: string
          outcome: Database["public"]["Enums"]["audit_outcome"]
          previous_hash: string
          recorded_at?: string
          request_id?: string | null
          request_method?: string | null
          request_route?: string | null
          resource_id?: string | null
          resource_name_snapshot?: string | null
          resource_type?: string | null
          session_hash?: string | null
          severity: Database["public"]["Enums"]["audit_severity"]
          subject_id?: string | null
          subject_type?: string | null
          tenant_id?: string | null
          user_agent_summary?: string | null
        }
        Update: {
          action?: string
          actor_auth_user_id?: string | null
          actor_display_name_snapshot?: string | null
          actor_permissions_snapshot?: Json
          actor_roles_snapshot?: Json
          actor_type?: Database["public"]["Enums"]["audit_actor_type"]
          actor_user_id?: string | null
          after_json?: Json
          audit_model_version?: number
          authorization_model_version?: number
          before_json?: Json
          causation_id?: string | null
          change_summary?: string | null
          client_ip_hash?: string | null
          correlation_id?: string | null
          department_id?: string | null
          event_category?: Database["public"]["Enums"]["audit_event_category"]
          event_hash?: string
          event_type?: string
          facility_id?: string | null
          id?: string
          metadata?: Json
          occurred_at?: string
          outcome?: Database["public"]["Enums"]["audit_outcome"]
          previous_hash?: string
          recorded_at?: string
          request_id?: string | null
          request_method?: string | null
          request_route?: string | null
          resource_id?: string | null
          resource_name_snapshot?: string | null
          resource_type?: string | null
          session_hash?: string | null
          severity?: Database["public"]["Enums"]["audit_severity"]
          subject_id?: string | null
          subject_type?: string | null
          tenant_id?: string | null
          user_agent_summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_export_requests: {
        Row: {
          filter_json: Json
          id: string
          notes: string | null
          reason: string | null
          requested_at: string
          requested_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["audit_export_status"]
          tenant_id: string | null
        }
        Insert: {
          filter_json?: Json
          id?: string
          notes?: string | null
          reason?: string | null
          requested_at?: string
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["audit_export_status"]
          tenant_id?: string | null
        }
        Update: {
          filter_json?: Json
          id?: string
          notes?: string | null
          reason?: string | null
          requested_at?: string
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["audit_export_status"]
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_export_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_export_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_export_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_retention_policies: {
        Row: {
          created_at: string
          description: string | null
          event_category:
            | Database["public"]["Enums"]["audit_event_category"]
            | null
          id: string
          legal_hold: boolean
          min_retention_days: number
          status: Database["public"]["Enums"]["audit_retention_status"]
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          event_category?:
            | Database["public"]["Enums"]["audit_event_category"]
            | null
          id?: string
          legal_hold?: boolean
          min_retention_days?: number
          status?: Database["public"]["Enums"]["audit_retention_status"]
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_category?:
            | Database["public"]["Enums"]["audit_event_category"]
            | null
          id?: string
          legal_hold?: boolean
          min_retention_days?: number
          status?: Database["public"]["Enums"]["audit_retention_status"]
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_retention_policies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      background_job_attempts: {
        Row: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_code: string | null
          error_summary: string | null
          exit_signal: string | null
          finished_at: string | null
          heartbeat_at: string | null
          host_fingerprint: string | null
          id: string
          job_id: string
          lease_version: number
          result_code: string | null
          result_hash: string | null
          result_summary: Json | null
          retry_after: string | null
          runtime_name: string | null
          runtime_version: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["background_attempt_status"]
          tenant_id: string | null
          timeout_seconds: number | null
          worker_id: string | null
          worker_instance_id: string | null
        }
        Insert: {
          attempt_number: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_summary?: string | null
          exit_signal?: string | null
          finished_at?: string | null
          heartbeat_at?: string | null
          host_fingerprint?: string | null
          id?: string
          job_id: string
          lease_version?: number
          result_code?: string | null
          result_hash?: string | null
          result_summary?: Json | null
          retry_after?: string | null
          runtime_name?: string | null
          runtime_version?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["background_attempt_status"]
          tenant_id?: string | null
          timeout_seconds?: number | null
          worker_id?: string | null
          worker_instance_id?: string | null
        }
        Update: {
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_summary?: string | null
          exit_signal?: string | null
          finished_at?: string | null
          heartbeat_at?: string | null
          host_fingerprint?: string | null
          id?: string
          job_id?: string
          lease_version?: number
          result_code?: string | null
          result_hash?: string | null
          result_summary?: Json | null
          retry_after?: string | null
          runtime_name?: string | null
          runtime_version?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["background_attempt_status"]
          tenant_id?: string | null
          timeout_seconds?: number | null
          worker_id?: string | null
          worker_instance_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "background_job_attempts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "background_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      background_job_schedules: {
        Row: {
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          cron_expression: string | null
          deduplication_template: string | null
          department_id: string | null
          end_at: string | null
          facility_id: string | null
          headers: Json
          id: string
          idempotency_template: string | null
          interval_seconds: number | null
          is_active: boolean
          job_key: string
          job_type_id: string
          last_failure_at: string | null
          last_run_at: string | null
          last_success_at: string | null
          max_catch_up_runs: number
          max_runs: number | null
          metadata: Json
          misfire_policy: Database["public"]["Enums"]["background_schedule_misfire_policy"]
          next_run_at: string | null
          overlap_policy: Database["public"]["Enums"]["background_schedule_overlap_policy"]
          paused_at: string | null
          paused_by_user_id: string | null
          payload: Json
          priority: Database["public"]["Enums"]["background_job_priority"]
          queue_name: string
          row_version: number
          run_at: string | null
          run_count: number
          schedule_key: string
          schedule_name: string
          schedule_type: Database["public"]["Enums"]["background_schedule_type"]
          start_at: string | null
          tenant_id: string | null
          timezone_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          cron_expression?: string | null
          deduplication_template?: string | null
          department_id?: string | null
          end_at?: string | null
          facility_id?: string | null
          headers?: Json
          id?: string
          idempotency_template?: string | null
          interval_seconds?: number | null
          is_active?: boolean
          job_key: string
          job_type_id: string
          last_failure_at?: string | null
          last_run_at?: string | null
          last_success_at?: string | null
          max_catch_up_runs?: number
          max_runs?: number | null
          metadata?: Json
          misfire_policy?: Database["public"]["Enums"]["background_schedule_misfire_policy"]
          next_run_at?: string | null
          overlap_policy?: Database["public"]["Enums"]["background_schedule_overlap_policy"]
          paused_at?: string | null
          paused_by_user_id?: string | null
          payload?: Json
          priority?: Database["public"]["Enums"]["background_job_priority"]
          queue_name?: string
          row_version?: number
          run_at?: string | null
          run_count?: number
          schedule_key: string
          schedule_name: string
          schedule_type: Database["public"]["Enums"]["background_schedule_type"]
          start_at?: string | null
          tenant_id?: string | null
          timezone_name?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          cron_expression?: string | null
          deduplication_template?: string | null
          department_id?: string | null
          end_at?: string | null
          facility_id?: string | null
          headers?: Json
          id?: string
          idempotency_template?: string | null
          interval_seconds?: number | null
          is_active?: boolean
          job_key?: string
          job_type_id?: string
          last_failure_at?: string | null
          last_run_at?: string | null
          last_success_at?: string | null
          max_catch_up_runs?: number
          max_runs?: number | null
          metadata?: Json
          misfire_policy?: Database["public"]["Enums"]["background_schedule_misfire_policy"]
          next_run_at?: string | null
          overlap_policy?: Database["public"]["Enums"]["background_schedule_overlap_policy"]
          paused_at?: string | null
          paused_by_user_id?: string | null
          payload?: Json
          priority?: Database["public"]["Enums"]["background_job_priority"]
          queue_name?: string
          row_version?: number
          run_at?: string | null
          run_count?: number
          schedule_key?: string
          schedule_name?: string
          schedule_type?: Database["public"]["Enums"]["background_schedule_type"]
          start_at?: string | null
          tenant_id?: string | null
          timezone_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "background_job_schedules_job_type_id_fkey"
            columns: ["job_type_id"]
            isOneToOne: false
            referencedRelation: "background_job_types"
            referencedColumns: ["id"]
          },
        ]
      }
      background_job_types: {
        Row: {
          category: Database["public"]["Enums"]["background_job_category"]
          contains_sensitive_data: boolean
          created_at: string
          default_max_attempts: number
          default_priority: Database["public"]["Enums"]["background_job_priority"]
          default_queue: string
          default_timeout_seconds: number
          description: string | null
          handler_contract_version: number
          heartbeat_interval_seconds: number
          id: string
          initial_retry_delay_seconds: number
          input_schema_hash: string
          input_schema_json: Json
          is_active: boolean
          is_internal: boolean
          job_key: string
          job_name: string
          job_version: number
          lease_seconds: number
          max_concurrency_global: number
          max_concurrency_per_facility: number | null
          max_concurrency_per_tenant: number
          max_retry_delay_seconds: number
          output_schema_hash: string
          output_schema_json: Json
          payload_classification: Database["public"]["Enums"]["background_job_classification"]
          row_version: number
          supports_cancellation: boolean
          supports_progress: boolean
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["background_job_category"]
          contains_sensitive_data?: boolean
          created_at?: string
          default_max_attempts?: number
          default_priority?: Database["public"]["Enums"]["background_job_priority"]
          default_queue?: string
          default_timeout_seconds?: number
          description?: string | null
          handler_contract_version?: number
          heartbeat_interval_seconds?: number
          id?: string
          initial_retry_delay_seconds?: number
          input_schema_hash: string
          input_schema_json?: Json
          is_active?: boolean
          is_internal?: boolean
          job_key: string
          job_name: string
          job_version: number
          lease_seconds?: number
          max_concurrency_global?: number
          max_concurrency_per_facility?: number | null
          max_concurrency_per_tenant?: number
          max_retry_delay_seconds?: number
          output_schema_hash: string
          output_schema_json?: Json
          payload_classification?: Database["public"]["Enums"]["background_job_classification"]
          row_version?: number
          supports_cancellation?: boolean
          supports_progress?: boolean
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["background_job_category"]
          contains_sensitive_data?: boolean
          created_at?: string
          default_max_attempts?: number
          default_priority?: Database["public"]["Enums"]["background_job_priority"]
          default_queue?: string
          default_timeout_seconds?: number
          description?: string | null
          handler_contract_version?: number
          heartbeat_interval_seconds?: number
          id?: string
          initial_retry_delay_seconds?: number
          input_schema_hash?: string
          input_schema_json?: Json
          is_active?: boolean
          is_internal?: boolean
          job_key?: string
          job_name?: string
          job_version?: number
          lease_seconds?: number
          max_concurrency_global?: number
          max_concurrency_per_facility?: number | null
          max_concurrency_per_tenant?: number
          max_retry_delay_seconds?: number
          output_schema_hash?: string
          output_schema_json?: Json
          payload_classification?: Database["public"]["Enums"]["background_job_classification"]
          row_version?: number
          supports_cancellation?: boolean
          supports_progress?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      background_jobs: {
        Row: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          attempt_count: number
          audit_model_version: number
          authorization_model_version: number
          available_at: string
          cancelled_at: string | null
          causation_id: string | null
          claimed_at: string | null
          claimed_by_worker_id: string | null
          completed_at: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          dead_lettered_at: string | null
          deadline_at: string | null
          deduplication_key: string | null
          department_id: string | null
          dependency_mode: string | null
          facility_id: string | null
          failed_at: string | null
          headers: Json
          id: string
          idempotency_key: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          lease_version: number
          max_attempts: number
          metadata: Json
          outbox_model_version: number
          parent_job_id: string | null
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["background_job_priority"]
          progress_message: string | null
          progress_percent: number | null
          queue_name: string
          replayed_from_job_id: string | null
          request_id: string | null
          result_hash: string | null
          result_summary: Json | null
          root_job_id: string | null
          row_version: number
          scheduled_for: string | null
          source_event_id: string | null
          source_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["background_job_source_type"]
          started_at: string | null
          status: Database["public"]["Enums"]["background_job_status"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          trace_id: string | null
          updated_at: string
        }
        Insert: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          aggregate_version?: number | null
          attempt_count?: number
          audit_model_version?: number
          authorization_model_version?: number
          available_at?: string
          cancelled_at?: string | null
          causation_id?: string | null
          claimed_at?: string | null
          claimed_by_worker_id?: string | null
          completed_at?: string | null
          correlation_id?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          dead_lettered_at?: string | null
          deadline_at?: string | null
          deduplication_key?: string | null
          department_id?: string | null
          dependency_mode?: string | null
          facility_id?: string | null
          failed_at?: string | null
          headers?: Json
          id?: string
          idempotency_key?: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version?: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code?: string | null
          last_error_summary?: string | null
          lease_expires_at?: string | null
          lease_version?: number
          max_attempts?: number
          metadata?: Json
          outbox_model_version?: number
          parent_job_id?: string | null
          payload?: Json
          payload_hash: string
          priority?: Database["public"]["Enums"]["background_job_priority"]
          progress_message?: string | null
          progress_percent?: number | null
          queue_name?: string
          replayed_from_job_id?: string | null
          request_id?: string | null
          result_hash?: string | null
          result_summary?: Json | null
          root_job_id?: string | null
          row_version?: number
          scheduled_for?: string | null
          source_event_id?: string | null
          source_id?: string | null
          source_schedule_id?: string | null
          source_type?: Database["public"]["Enums"]["background_job_source_type"]
          started_at?: string | null
          status?: Database["public"]["Enums"]["background_job_status"]
          subject_id?: string | null
          subject_type?: string | null
          tenant_id?: string | null
          trace_id?: string | null
          updated_at?: string
        }
        Update: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          aggregate_version?: number | null
          attempt_count?: number
          audit_model_version?: number
          authorization_model_version?: number
          available_at?: string
          cancelled_at?: string | null
          causation_id?: string | null
          claimed_at?: string | null
          claimed_by_worker_id?: string | null
          completed_at?: string | null
          correlation_id?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          dead_lettered_at?: string | null
          deadline_at?: string | null
          deduplication_key?: string | null
          department_id?: string | null
          dependency_mode?: string | null
          facility_id?: string | null
          failed_at?: string | null
          headers?: Json
          id?: string
          idempotency_key?: string | null
          job_category?: Database["public"]["Enums"]["background_job_category"]
          job_hash?: string
          job_key?: string
          job_model_version?: number
          job_name?: string
          job_type_id?: string
          job_version?: number
          last_error_code?: string | null
          last_error_summary?: string | null
          lease_expires_at?: string | null
          lease_version?: number
          max_attempts?: number
          metadata?: Json
          outbox_model_version?: number
          parent_job_id?: string | null
          payload?: Json
          payload_hash?: string
          priority?: Database["public"]["Enums"]["background_job_priority"]
          progress_message?: string | null
          progress_percent?: number | null
          queue_name?: string
          replayed_from_job_id?: string | null
          request_id?: string | null
          result_hash?: string | null
          result_summary?: Json | null
          root_job_id?: string | null
          row_version?: number
          scheduled_for?: string | null
          source_event_id?: string | null
          source_id?: string | null
          source_schedule_id?: string | null
          source_type?: Database["public"]["Enums"]["background_job_source_type"]
          started_at?: string | null
          status?: Database["public"]["Enums"]["background_job_status"]
          subject_id?: string | null
          subject_type?: string | null
          tenant_id?: string | null
          trace_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "background_jobs_job_type_id_fkey"
            columns: ["job_type_id"]
            isOneToOne: false
            referencedRelation: "background_job_types"
            referencedColumns: ["id"]
          },
        ]
      }
      background_schedule_firings: {
        Row: {
          created_at: string
          error_code: string | null
          error_summary: string | null
          id: string
          job_id: string | null
          materialized_at: string
          misfire_delay_seconds: number | null
          misfire_detected: boolean
          schedule_id: string
          scheduled_occurrence_at: string
          skip_reason: string | null
          status: Database["public"]["Enums"]["background_schedule_firing_status"]
          tenant_id: string | null
        }
        Insert: {
          created_at?: string
          error_code?: string | null
          error_summary?: string | null
          id?: string
          job_id?: string | null
          materialized_at?: string
          misfire_delay_seconds?: number | null
          misfire_detected?: boolean
          schedule_id: string
          scheduled_occurrence_at: string
          skip_reason?: string | null
          status?: Database["public"]["Enums"]["background_schedule_firing_status"]
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          error_summary?: string | null
          id?: string
          job_id?: string | null
          materialized_at?: string
          misfire_delay_seconds?: number | null
          misfire_detected?: boolean
          schedule_id?: string
          scheduled_occurrence_at?: string
          skip_reason?: string | null
          status?: Database["public"]["Enums"]["background_schedule_firing_status"]
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "background_schedule_firings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "background_job_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      background_worker_heartbeats: {
        Row: {
          available_slots: number
          claimed_count: number
          cpu_summary: string | null
          created_at: string
          event_loop_lag_ms: number | null
          id: string
          last_error_code: string | null
          last_error_summary: string | null
          memory_summary: string | null
          recorded_at: string
          running_count: number
          status: Database["public"]["Enums"]["background_worker_status"]
          worker_id: string
        }
        Insert: {
          available_slots?: number
          claimed_count?: number
          cpu_summary?: string | null
          created_at?: string
          event_loop_lag_ms?: number | null
          id?: string
          last_error_code?: string | null
          last_error_summary?: string | null
          memory_summary?: string | null
          recorded_at?: string
          running_count?: number
          status: Database["public"]["Enums"]["background_worker_status"]
          worker_id: string
        }
        Update: {
          available_slots?: number
          claimed_count?: number
          cpu_summary?: string | null
          created_at?: string
          event_loop_lag_ms?: number | null
          id?: string
          last_error_code?: string | null
          last_error_summary?: string | null
          memory_summary?: string | null
          recorded_at?: string
          running_count?: number
          status?: Database["public"]["Enums"]["background_worker_status"]
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "background_worker_heartbeats_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "background_workers"
            referencedColumns: ["id"]
          },
        ]
      }
      background_workers: {
        Row: {
          application_version: string | null
          created_at: string
          current_claimed_count: number
          deployment_id: string | null
          draining_at: string | null
          environment_name: string | null
          host_fingerprint: string | null
          id: string
          last_heartbeat_at: string | null
          max_concurrency: number
          metadata: Json
          row_version: number
          runtime_name: string | null
          runtime_version: string | null
          started_at: string
          status: Database["public"]["Enums"]["background_worker_status"]
          stopped_at: string | null
          supported_job_keys: string[]
          supported_queues: string[]
          updated_at: string
          worker_instance_id: string
          worker_name: string
        }
        Insert: {
          application_version?: string | null
          created_at?: string
          current_claimed_count?: number
          deployment_id?: string | null
          draining_at?: string | null
          environment_name?: string | null
          host_fingerprint?: string | null
          id?: string
          last_heartbeat_at?: string | null
          max_concurrency?: number
          metadata?: Json
          row_version?: number
          runtime_name?: string | null
          runtime_version?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["background_worker_status"]
          stopped_at?: string | null
          supported_job_keys?: string[]
          supported_queues?: string[]
          updated_at?: string
          worker_instance_id: string
          worker_name: string
        }
        Update: {
          application_version?: string | null
          created_at?: string
          current_claimed_count?: number
          deployment_id?: string | null
          draining_at?: string | null
          environment_name?: string | null
          host_fingerprint?: string | null
          id?: string
          last_heartbeat_at?: string | null
          max_concurrency?: number
          metadata?: Json
          row_version?: number
          runtime_name?: string | null
          runtime_version?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["background_worker_status"]
          stopped_at?: string | null
          supported_job_keys?: string[]
          supported_queues?: string[]
          updated_at?: string
          worker_instance_id?: string
          worker_name?: string
        }
        Relationships: []
      }
      departments: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          department_type: Database["public"]["Enums"]["department_type"]
          depth: number
          facility_id: string
          id: string
          metadata: Json
          name: string
          parent_department_id: string | null
          path: string
          row_version: number
          short_name: string | null
          sort_order: number
          status: Database["public"]["Enums"]["department_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          department_type?: Database["public"]["Enums"]["department_type"]
          depth?: number
          facility_id: string
          id?: string
          metadata?: Json
          name: string
          parent_department_id?: string | null
          path?: string
          row_version?: number
          short_name?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["department_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          department_type?: Database["public"]["Enums"]["department_type"]
          depth?: number
          facility_id?: string
          id?: string
          metadata?: Json
          name?: string
          parent_department_id?: string | null
          path?: string
          row_version?: number
          short_name?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["department_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_facility_fk"
            columns: ["tenant_id", "facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "departments_parent_same_facility_fk"
            columns: ["tenant_id", "facility_id", "parent_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["tenant_id", "facility_id", "id"]
          },
        ]
      }
      document_audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: Json
          document_id: string | null
          id: string
          target_name: string | null
          tenant_id: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json
          document_id?: string | null
          id?: string
          target_name?: string | null
          tenant_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json
          document_id?: string | null
          id?: string
          target_name?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      document_shares: {
        Row: {
          created_at: string
          created_by: string | null
          document_id: string
          expires_at: string | null
          id: string
          note: string | null
          permission: string
          subject_id: string
          subject_type: Database["public"]["Enums"]["document_share_subject_type"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          document_id: string
          expires_at?: string | null
          id?: string
          note?: string | null
          permission?: string
          subject_id: string
          subject_type: Database["public"]["Enums"]["document_share_subject_type"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_id?: string
          expires_at?: string | null
          id?: string
          note?: string | null
          permission?: string
          subject_id?: string
          subject_type?: Database["public"]["Enums"]["document_share_subject_type"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_shares_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_shares_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          action: string
          actor: string | null
          actor_email: string | null
          created_at: string
          document_id: string
          file_type: string
          id: string
          note: string | null
          size_bytes: number
          snapshot: Json
          storage_path: string | null
          tenant_id: string
          version: string
        }
        Insert: {
          action: string
          actor?: string | null
          actor_email?: string | null
          created_at?: string
          document_id: string
          file_type: string
          id?: string
          note?: string | null
          size_bytes?: number
          snapshot?: Json
          storage_path?: string | null
          tenant_id: string
          version: string
        }
        Update: {
          action?: string
          actor?: string | null
          actor_email?: string | null
          created_at?: string
          document_id?: string
          file_type?: string
          id?: string
          note?: string | null
          size_bytes?: number
          snapshot?: Json
          storage_path?: string | null
          tenant_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_versions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          current_version: string
          file_type: string
          id: string
          issued_date: string | null
          metadata: Json
          name: string
          row_version: number
          size_bytes: number
          storage_path: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          current_version?: string
          file_type: string
          id?: string
          issued_date?: string | null
          metadata?: Json
          name: string
          row_version?: number
          size_bytes?: number
          storage_path?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          current_version?: string
          file_type?: string
          id?: string
          issued_date?: string | null
          metadata?: Json
          name?: string
          row_version?: number
          size_bytes?: number
          storage_path?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      facilities: {
        Row: {
          address: Json | null
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          facility_type: Database["public"]["Enums"]["facility_type"]
          id: string
          metadata: Json
          name: string
          phone: string | null
          province_code: string | null
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["facility_status"]
          tenant_id: string
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: Json | null
          code: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_type?: Database["public"]["Enums"]["facility_type"]
          id?: string
          metadata?: Json
          name: string
          phone?: string | null
          province_code?: string | null
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["facility_status"]
          tenant_id: string
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: Json | null
          code?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_type?: Database["public"]["Enums"]["facility_type"]
          id?: string
          metadata?: Json
          name?: string
          phone?: string | null
          province_code?: string | null
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["facility_status"]
          tenant_id?: string
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facilities_tenant_fk"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      idp_assignment_items: {
        Row: {
          assignment_id: string
          completed_at: string | null
          created_at: string
          due_date: string | null
          id: string
          source_certificate_id: string | null
          source_enrollment_id: string | null
          status: Database["public"]["Enums"]["idp_item_status"]
          template_item_id: string
          updated_at: string
        }
        Insert: {
          assignment_id: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          source_certificate_id?: string | null
          source_enrollment_id?: string | null
          status?: Database["public"]["Enums"]["idp_item_status"]
          template_item_id: string
          updated_at?: string
        }
        Update: {
          assignment_id?: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          source_certificate_id?: string | null
          source_enrollment_id?: string | null
          status?: Database["public"]["Enums"]["idp_item_status"]
          template_item_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "idp_assignment_items_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "idp_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idp_assignment_items_template_item_id_fkey"
            columns: ["template_item_id"]
            isOneToOne: false
            referencedRelation: "idp_template_items"
            referencedColumns: ["id"]
          },
        ]
      }
      idp_assignments: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          notes: string | null
          progress_pct: number
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          start_date: string
          status: Database["public"]["Enums"]["idp_assignment_status"]
          template_id: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          progress_pct?: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["idp_assignment_status"]
          template_id: string
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          progress_pct?: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["idp_assignment_status"]
          template_id?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idp_assignments_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "idp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idp_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      idp_template_items: {
        Row: {
          created_at: string
          due_months: number
          id: string
          order_index: number
          ref_id: string | null
          ref_kind: Database["public"]["Enums"]["idp_item_ref_kind"]
          ref_label: string
          required: boolean
          template_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          due_months?: number
          id?: string
          order_index?: number
          ref_id?: string | null
          ref_kind: Database["public"]["Enums"]["idp_item_ref_kind"]
          ref_label: string
          required?: boolean
          template_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          due_months?: number
          id?: string
          order_index?: number
          ref_id?: string | null
          ref_kind?: Database["public"]["Enums"]["idp_item_ref_kind"]
          ref_label?: string
          required?: boolean
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "idp_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "idp_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      idp_templates: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          position: string | null
          specialty: string | null
          status: Database["public"]["Enums"]["idp_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          position?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["idp_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          position?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["idp_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "idp_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_aggregate_sequences: {
        Row: {
          aggregate_id: string
          aggregate_type: string
          next_version: number
          updated_at: string
        }
        Insert: {
          aggregate_id: string
          aggregate_type: string
          next_version?: number
          updated_at?: string
        }
        Update: {
          aggregate_id?: string
          aggregate_type?: string
          next_version?: number
          updated_at?: string
        }
        Relationships: []
      }
      integration_consumer_inbox: {
        Row: {
          consumer_code: string
          error_code: string | null
          error_message: string | null
          event_id: string
          first_seen_at: string
          id: string
          metadata: Json
          processed_at: string | null
          status: Database["public"]["Enums"]["integration_inbox_status"]
        }
        Insert: {
          consumer_code: string
          error_code?: string | null
          error_message?: string | null
          event_id: string
          first_seen_at?: string
          id?: string
          metadata?: Json
          processed_at?: string | null
          status?: Database["public"]["Enums"]["integration_inbox_status"]
        }
        Update: {
          consumer_code?: string
          error_code?: string | null
          error_message?: string | null
          event_id?: string
          first_seen_at?: string
          id?: string
          metadata?: Json
          processed_at?: string | null
          status?: Database["public"]["Enums"]["integration_inbox_status"]
        }
        Relationships: [
          {
            foreignKeyName: "integration_consumer_inbox_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "integration_outbox_events"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_delivery_attempts: {
        Row: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_code: string | null
          error_message: string | null
          event_id: string
          finished_at: string | null
          id: string
          metadata: Json
          started_at: string
          status: Database["public"]["Enums"]["integration_delivery_status"]
          worker_id: string | null
        }
        Insert: {
          attempt_number: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_message?: string | null
          event_id: string
          finished_at?: string | null
          id?: string
          metadata?: Json
          started_at?: string
          status: Database["public"]["Enums"]["integration_delivery_status"]
          worker_id?: string | null
        }
        Update: {
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_message?: string | null
          event_id?: string
          finished_at?: string | null
          id?: string
          metadata?: Json
          started_at?: string
          status?: Database["public"]["Enums"]["integration_delivery_status"]
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integration_delivery_attempts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "integration_outbox_events"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_event_types: {
        Row: {
          aggregate_type: string
          category: Database["public"]["Enums"]["integration_event_category"]
          classification: Database["public"]["Enums"]["integration_event_classification"]
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          payload_schema: Json
          status: string
          type_code: string
          updated_at: string
          version: number
        }
        Insert: {
          aggregate_type: string
          category: Database["public"]["Enums"]["integration_event_category"]
          classification?: Database["public"]["Enums"]["integration_event_classification"]
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          payload_schema?: Json
          status?: string
          type_code: string
          updated_at?: string
          version: number
        }
        Update: {
          aggregate_type?: string
          category?: Database["public"]["Enums"]["integration_event_category"]
          classification?: Database["public"]["Enums"]["integration_event_classification"]
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          payload_schema?: Json
          status?: string
          type_code?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      integration_outbox_events: {
        Row: {
          actor_auth_user_id: string | null
          actor_user_id: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts: number
          available_at: string
          causation_id: string | null
          claimed_at: string | null
          claimed_by: string | null
          classification: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id: string | null
          dead_lettered_at: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id: string | null
          failed_at: string | null
          id: string
          last_error_code: string | null
          last_error_message: string | null
          lease_expires_at: string | null
          max_attempts: number
          metadata: Json
          next_retry_at: string | null
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at: string
          request_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          actor_auth_user_id?: string | null
          actor_user_id?: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts?: number
          available_at?: string
          causation_id?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          classification?: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id?: string | null
          dead_lettered_at?: string | null
          department_id?: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id?: string | null
          failed_at?: string | null
          id?: string
          last_error_code?: string | null
          last_error_message?: string | null
          lease_expires_at?: string | null
          max_attempts?: number
          metadata?: Json
          next_retry_at?: string | null
          occurred_at?: string
          outbox_model_version?: number
          payload?: Json
          payload_hash: string
          priority?: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at?: string
          request_id?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          actor_auth_user_id?: string | null
          actor_user_id?: string | null
          aggregate_id?: string
          aggregate_type?: string
          aggregate_version?: number
          attempts?: number
          available_at?: string
          causation_id?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          classification?: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id?: string | null
          dead_lettered_at?: string | null
          department_id?: string | null
          event_category?: Database["public"]["Enums"]["integration_event_category"]
          event_hash?: string
          event_type?: string
          event_version?: number
          facility_id?: string | null
          failed_at?: string | null
          id?: string
          last_error_code?: string | null
          last_error_message?: string | null
          lease_expires_at?: string | null
          max_attempts?: number
          metadata?: Json
          next_retry_at?: string | null
          occurred_at?: string
          outbox_model_version?: number
          payload?: Json
          payload_hash?: string
          priority?: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at?: string
          request_id?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notification_deliveries: {
        Row: {
          attempt_count: number
          available_at: string
          background_job_id: string | null
          cancelled_at: string | null
          channel: Database["public"]["Enums"]["notification_channel"]
          claimed_at: string | null
          claimed_by_worker_id: string | null
          created_at: string
          delivered_at: string | null
          destination_hash: string | null
          destination_hint: string | null
          digest_decision: Json
          expired_at: string | null
          failed_at: string | null
          id: string
          idempotency_key: string | null
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          max_attempts: number
          notification_id: string
          notification_recipient_id: string
          policy_decision: Json
          preference_decision: Json
          provider_key: string | null
          quiet_hour_decision: Json
          row_version: number
          scheduled_for: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          suppressed_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          attempt_count?: number
          available_at?: string
          background_job_id?: string | null
          cancelled_at?: string | null
          channel: Database["public"]["Enums"]["notification_channel"]
          claimed_at?: string | null
          claimed_by_worker_id?: string | null
          created_at?: string
          delivered_at?: string | null
          destination_hash?: string | null
          destination_hint?: string | null
          digest_decision?: Json
          expired_at?: string | null
          failed_at?: string | null
          id?: string
          idempotency_key?: string | null
          last_error_code?: string | null
          last_error_summary?: string | null
          lease_expires_at?: string | null
          max_attempts?: number
          notification_id: string
          notification_recipient_id: string
          policy_decision?: Json
          preference_decision?: Json
          provider_key?: string | null
          quiet_hour_decision?: Json
          row_version?: number
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          suppressed_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          available_at?: string
          background_job_id?: string | null
          cancelled_at?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"]
          claimed_at?: string | null
          claimed_by_worker_id?: string | null
          created_at?: string
          delivered_at?: string | null
          destination_hash?: string | null
          destination_hint?: string | null
          digest_decision?: Json
          expired_at?: string | null
          failed_at?: string | null
          id?: string
          idempotency_key?: string | null
          last_error_code?: string | null
          last_error_summary?: string | null
          lease_expires_at?: string | null
          max_attempts?: number
          notification_id?: string
          notification_recipient_id?: string
          policy_decision?: Json
          preference_decision?: Json
          provider_key?: string | null
          quiet_hour_decision?: Json
          row_version?: number
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          suppressed_at?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_claimed_by_worker_id_fkey"
            columns: ["claimed_by_worker_id"]
            isOneToOne: false
            referencedRelation: "background_workers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_deliveries_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_deliveries_notification_recipient_id_fkey"
            columns: ["notification_recipient_id"]
            isOneToOne: false
            referencedRelation: "notification_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_deliveries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_delivery_attempts: {
        Row: {
          attempt_number: number
          background_job_id: string | null
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          duration_ms: number | null
          error_code: string | null
          error_summary: string | null
          finished_at: string | null
          id: string
          notification_delivery_id: string
          notification_id: string
          provider_key: string | null
          provider_message_id_hash: string | null
          provider_response_code: string | null
          retry_after: string | null
          started_at: string
          status: Database["public"]["Enums"]["notification_attempt_status"]
          tenant_id: string | null
          worker_id: string | null
        }
        Insert: {
          attempt_number: number
          background_job_id?: string | null
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_summary?: string | null
          finished_at?: string | null
          id?: string
          notification_delivery_id: string
          notification_id: string
          provider_key?: string | null
          provider_message_id_hash?: string | null
          provider_response_code?: string | null
          retry_after?: string | null
          started_at?: string
          status: Database["public"]["Enums"]["notification_attempt_status"]
          tenant_id?: string | null
          worker_id?: string | null
        }
        Update: {
          attempt_number?: number
          background_job_id?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          error_summary?: string | null
          finished_at?: string | null
          id?: string
          notification_delivery_id?: string
          notification_id?: string
          provider_key?: string | null
          provider_message_id_hash?: string | null
          provider_response_code?: string | null
          retry_after?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["notification_attempt_status"]
          tenant_id?: string | null
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_delivery_attempts_notification_delivery_id_fkey"
            columns: ["notification_delivery_id"]
            isOneToOne: false
            referencedRelation: "notification_deliveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_delivery_attempts_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_delivery_attempts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_delivery_attempts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "background_workers"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_event_bindings: {
        Row: {
          binding_key: string
          channel_override:
            | Database["public"]["Enums"]["notification_channel"]
            | null
          created_at: string
          event_key: string
          id: string
          is_active: boolean
          notification_key: string
          payload_mapping_version: number
          priority_override:
            | Database["public"]["Enums"]["notification_priority"]
            | null
          recipient_strategy: string
          row_version: number
          template_locale_strategy: string
          updated_at: string
        }
        Insert: {
          binding_key: string
          channel_override?:
            | Database["public"]["Enums"]["notification_channel"]
            | null
          created_at?: string
          event_key: string
          id?: string
          is_active?: boolean
          notification_key: string
          payload_mapping_version?: number
          priority_override?:
            | Database["public"]["Enums"]["notification_priority"]
            | null
          recipient_strategy?: string
          row_version?: number
          template_locale_strategy?: string
          updated_at?: string
        }
        Update: {
          binding_key?: string
          channel_override?:
            | Database["public"]["Enums"]["notification_channel"]
            | null
          created_at?: string
          event_key?: string
          id?: string
          is_active?: boolean
          notification_key?: string
          payload_mapping_version?: number
          priority_override?:
            | Database["public"]["Enums"]["notification_priority"]
            | null
          recipient_strategy?: string
          row_version?: number
          template_locale_strategy?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          allow_mandatory_override: boolean
          allow_urgent_bypass: boolean
          created_at: string
          digest_day_of_week: number | null
          digest_mode: Database["public"]["Enums"]["notification_digest_mode"]
          digest_time: string | null
          email_enabled: boolean
          id: string
          in_app_enabled: boolean
          notification_category:
            | Database["public"]["Enums"]["notification_category"]
            | null
          notification_key: string | null
          push_enabled: boolean
          quiet_hours_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          row_version: number
          sms_enabled: boolean
          tenant_id: string | null
          timezone_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_mandatory_override?: boolean
          allow_urgent_bypass?: boolean
          created_at?: string
          digest_day_of_week?: number | null
          digest_mode?: Database["public"]["Enums"]["notification_digest_mode"]
          digest_time?: string | null
          email_enabled?: boolean
          id?: string
          in_app_enabled?: boolean
          notification_category?:
            | Database["public"]["Enums"]["notification_category"]
            | null
          notification_key?: string | null
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          row_version?: number
          sms_enabled?: boolean
          tenant_id?: string | null
          timezone_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_mandatory_override?: boolean
          allow_urgent_bypass?: boolean
          created_at?: string
          digest_day_of_week?: number | null
          digest_mode?: Database["public"]["Enums"]["notification_digest_mode"]
          digest_time?: string | null
          email_enabled?: boolean
          id?: string
          in_app_enabled?: boolean
          notification_category?:
            | Database["public"]["Enums"]["notification_category"]
            | null
          notification_key?: string | null
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          row_version?: number
          sms_enabled?: boolean
          tenant_id?: string | null
          timezone_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_recipients: {
        Row: {
          archived_at: string | null
          created_at: string
          deleted_for_user_at: string | null
          delivery_state: string
          email_eligible: boolean
          id: string
          in_app_eligible: boolean
          is_archived: boolean
          is_deleted_for_user: boolean
          is_read: boolean
          notification_id: string
          policy_snapshot: Json
          preference_snapshot: Json
          push_eligible: boolean
          read_at: string | null
          recipient_group_key: string | null
          recipient_locale: string
          recipient_role_code: string | null
          recipient_timezone: string
          recipient_type: Database["public"]["Enums"]["notification_recipient_type"]
          recipient_user_id: string | null
          resolution_metadata: Json
          resolved_user_id: string
          row_version: number
          sms_eligible: boolean
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          deleted_for_user_at?: string | null
          delivery_state?: string
          email_eligible?: boolean
          id?: string
          in_app_eligible?: boolean
          is_archived?: boolean
          is_deleted_for_user?: boolean
          is_read?: boolean
          notification_id: string
          policy_snapshot?: Json
          preference_snapshot?: Json
          push_eligible?: boolean
          read_at?: string | null
          recipient_group_key?: string | null
          recipient_locale?: string
          recipient_role_code?: string | null
          recipient_timezone?: string
          recipient_type?: Database["public"]["Enums"]["notification_recipient_type"]
          recipient_user_id?: string | null
          resolution_metadata?: Json
          resolved_user_id: string
          row_version?: number
          sms_eligible?: boolean
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          deleted_for_user_at?: string | null
          delivery_state?: string
          email_eligible?: boolean
          id?: string
          in_app_eligible?: boolean
          is_archived?: boolean
          is_deleted_for_user?: boolean
          is_read?: boolean
          notification_id?: string
          policy_snapshot?: Json
          preference_snapshot?: Json
          push_eligible?: boolean
          read_at?: string | null
          recipient_group_key?: string | null
          recipient_locale?: string
          recipient_role_code?: string | null
          recipient_timezone?: string
          recipient_type?: Database["public"]["Enums"]["notification_recipient_type"]
          recipient_user_id?: string | null
          resolution_metadata?: Json
          resolved_user_id?: string
          row_version?: number
          sms_eligible?: boolean
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_recipients_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_recipients_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_recipients_resolved_user_id_fkey"
            columns: ["resolved_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_recipients_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_suppressions: {
        Row: {
          created_at: string
          id: string
          notification_delivery_id: string | null
          notification_id: string | null
          notification_recipient_id: string | null
          policy_source: string | null
          preference_snapshot: Json
          reason_code: string | null
          reason_summary: string | null
          suppression_type: Database["public"]["Enums"]["notification_suppression_type"]
          tenant_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          notification_delivery_id?: string | null
          notification_id?: string | null
          notification_recipient_id?: string | null
          policy_source?: string | null
          preference_snapshot?: Json
          reason_code?: string | null
          reason_summary?: string | null
          suppression_type: Database["public"]["Enums"]["notification_suppression_type"]
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notification_delivery_id?: string | null
          notification_id?: string | null
          notification_recipient_id?: string | null
          policy_source?: string | null
          preference_snapshot?: Json
          reason_code?: string | null
          reason_summary?: string | null
          suppression_type?: Database["public"]["Enums"]["notification_suppression_type"]
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_suppressions_notification_delivery_id_fkey"
            columns: ["notification_delivery_id"]
            isOneToOne: false
            referencedRelation: "notification_deliveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_suppressions_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_suppressions_notification_recipient_id_fkey"
            columns: ["notification_recipient_id"]
            isOneToOne: false
            referencedRelation: "notification_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_suppressions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_template_versions: {
        Row: {
          action_label_template: string | null
          action_url_template: string | null
          body_template: string
          content_classification: Database["public"]["Enums"]["notification_classification"]
          created_at: string
          created_by_user_id: string | null
          id: string
          is_published: boolean
          locale: string
          notification_template_id: string
          published_at: string | null
          retired_at: string | null
          short_body_template: string | null
          subject_template: string | null
          template_hash: string
          tenant_id: string | null
          title_template: string
          variable_schema_json: Json
          version_number: number
        }
        Insert: {
          action_label_template?: string | null
          action_url_template?: string | null
          body_template: string
          content_classification?: Database["public"]["Enums"]["notification_classification"]
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          is_published?: boolean
          locale: string
          notification_template_id: string
          published_at?: string | null
          retired_at?: string | null
          short_body_template?: string | null
          subject_template?: string | null
          template_hash: string
          tenant_id?: string | null
          title_template: string
          variable_schema_json?: Json
          version_number: number
        }
        Update: {
          action_label_template?: string | null
          action_url_template?: string | null
          body_template?: string
          content_classification?: Database["public"]["Enums"]["notification_classification"]
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          is_published?: boolean
          locale?: string
          notification_template_id?: string
          published_at?: string | null
          retired_at?: string | null
          short_body_template?: string | null
          subject_template?: string | null
          template_hash?: string
          tenant_id?: string | null
          title_template?: string
          variable_schema_json?: Json
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "notification_template_versions_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_template_versions_notification_template_id_fkey"
            columns: ["notification_template_id"]
            isOneToOne: false
            referencedRelation: "notification_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_template_versions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_templates: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          default_locale: string
          id: string
          is_active: boolean
          notification_type_id: string
          row_version: number
          template_key: string
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          default_locale?: string
          id?: string
          is_active?: boolean
          notification_type_id: string
          row_version?: number
          template_key?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          default_locale?: string
          id?: string
          is_active?: boolean
          notification_type_id?: string
          row_version?: number
          template_key?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_templates_notification_type_id_fkey"
            columns: ["notification_type_id"]
            isOneToOne: false
            referencedRelation: "notification_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_tenant_policies: {
        Row: {
          allow_email: boolean
          allow_push: boolean
          allow_sms: boolean
          created_at: string
          critical_bypass_quiet_hours: boolean
          default_digest_mode: Database["public"]["Enums"]["notification_digest_mode"]
          default_email_enabled: boolean
          default_in_app_enabled: boolean
          default_locale: string
          default_push_enabled: boolean
          default_sms_enabled: boolean
          default_timezone_name: string
          digest_enabled: boolean
          id: string
          mandatory_in_app_for_security: boolean
          mandatory_in_app_for_system: boolean
          max_external_deliveries_per_user_per_hour: number
          max_notifications_per_user_per_hour: number
          quiet_hours_default_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          row_version: number
          tenant_id: string
          updated_at: string
          urgent_bypass_quiet_hours: boolean
        }
        Insert: {
          allow_email?: boolean
          allow_push?: boolean
          allow_sms?: boolean
          created_at?: string
          critical_bypass_quiet_hours?: boolean
          default_digest_mode?: Database["public"]["Enums"]["notification_digest_mode"]
          default_email_enabled?: boolean
          default_in_app_enabled?: boolean
          default_locale?: string
          default_push_enabled?: boolean
          default_sms_enabled?: boolean
          default_timezone_name?: string
          digest_enabled?: boolean
          id?: string
          mandatory_in_app_for_security?: boolean
          mandatory_in_app_for_system?: boolean
          max_external_deliveries_per_user_per_hour?: number
          max_notifications_per_user_per_hour?: number
          quiet_hours_default_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          row_version?: number
          tenant_id: string
          updated_at?: string
          urgent_bypass_quiet_hours?: boolean
        }
        Update: {
          allow_email?: boolean
          allow_push?: boolean
          allow_sms?: boolean
          created_at?: string
          critical_bypass_quiet_hours?: boolean
          default_digest_mode?: Database["public"]["Enums"]["notification_digest_mode"]
          default_email_enabled?: boolean
          default_in_app_enabled?: boolean
          default_locale?: string
          default_push_enabled?: boolean
          default_sms_enabled?: boolean
          default_timezone_name?: string
          digest_enabled?: boolean
          id?: string
          mandatory_in_app_for_security?: boolean
          mandatory_in_app_for_system?: boolean
          max_external_deliveries_per_user_per_hour?: number
          max_notifications_per_user_per_hour?: number
          quiet_hours_default_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          row_version?: number
          tenant_id?: string
          updated_at?: string
          urgent_bypass_quiet_hours?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "notification_tenant_policies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_types: {
        Row: {
          allows_user_opt_out: boolean
          category: Database["public"]["Enums"]["notification_category"]
          contains_sensitive_data: boolean
          created_at: string
          deduplication_window_seconds: number | null
          default_channels: Database["public"]["Enums"]["notification_channel"][]
          default_expiration_seconds: number | null
          default_priority: Database["public"]["Enums"]["notification_priority"]
          default_severity: Database["public"]["Enums"]["notification_severity"]
          description: string | null
          id: string
          is_active: boolean
          is_internal: boolean
          is_mandatory: boolean
          mandatory_channels: Database["public"]["Enums"]["notification_channel"][]
          notification_key: string | null
          notification_name: string
          notification_version: number
          payload_classification: Database["public"]["Enums"]["notification_classification"]
          payload_schema_hash: string | null
          payload_schema_json: Json
          row_version: number
          supports_digest: boolean
          updated_at: string
        }
        Insert: {
          allows_user_opt_out?: boolean
          category: Database["public"]["Enums"]["notification_category"]
          contains_sensitive_data?: boolean
          created_at?: string
          deduplication_window_seconds?: number | null
          default_channels?: Database["public"]["Enums"]["notification_channel"][]
          default_expiration_seconds?: number | null
          default_priority?: Database["public"]["Enums"]["notification_priority"]
          default_severity?: Database["public"]["Enums"]["notification_severity"]
          description?: string | null
          id?: string
          is_active?: boolean
          is_internal?: boolean
          is_mandatory?: boolean
          mandatory_channels?: Database["public"]["Enums"]["notification_channel"][]
          notification_key?: string | null
          notification_name: string
          notification_version: number
          payload_classification?: Database["public"]["Enums"]["notification_classification"]
          payload_schema_hash?: string | null
          payload_schema_json?: Json
          row_version?: number
          supports_digest?: boolean
          updated_at?: string
        }
        Update: {
          allows_user_opt_out?: boolean
          category?: Database["public"]["Enums"]["notification_category"]
          contains_sensitive_data?: boolean
          created_at?: string
          deduplication_window_seconds?: number | null
          default_channels?: Database["public"]["Enums"]["notification_channel"][]
          default_expiration_seconds?: number | null
          default_priority?: Database["public"]["Enums"]["notification_priority"]
          default_severity?: Database["public"]["Enums"]["notification_severity"]
          description?: string | null
          id?: string
          is_active?: boolean
          is_internal?: boolean
          is_mandatory?: boolean
          mandatory_channels?: Database["public"]["Enums"]["notification_channel"][]
          notification_key?: string | null
          notification_name?: string
          notification_version?: number
          payload_classification?: Database["public"]["Enums"]["notification_classification"]
          payload_schema_hash?: string | null
          payload_schema_json?: Json
          row_version?: number
          supports_digest?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          audit_model_version: number
          authorization_model_version: number
          cancelled_at: string | null
          category: Database["public"]["Enums"]["notification_category"]
          causation_id: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          deduplication_key: string | null
          department_id: string | null
          expires_at: string | null
          facility_id: string | null
          id: string
          idempotency_key: string | null
          job_model_version: number
          locale: string
          metadata: Json
          notification_hash: string
          notification_key: string
          notification_model_version: number
          notification_name: string
          notification_type_id: string
          notification_version: number
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["notification_priority"]
          rendered_action_label: string | null
          rendered_action_url: string | null
          rendered_body: string | null
          rendered_short_body: string | null
          rendered_title: string | null
          request_id: string | null
          row_version: number
          severity: Database["public"]["Enums"]["notification_severity"]
          source_event_id: string | null
          source_id: string | null
          source_job_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["notification_source_type"]
          status: Database["public"]["Enums"]["notification_status"]
          subject_id: string | null
          subject_type: string | null
          template_hash: string | null
          template_version_id: string | null
          tenant_id: string | null
          trace_id: string | null
        }
        Insert: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          aggregate_version?: number | null
          audit_model_version?: number
          authorization_model_version?: number
          cancelled_at?: string | null
          category: Database["public"]["Enums"]["notification_category"]
          causation_id?: string | null
          correlation_id?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          deduplication_key?: string | null
          department_id?: string | null
          expires_at?: string | null
          facility_id?: string | null
          id?: string
          idempotency_key?: string | null
          job_model_version?: number
          locale?: string
          metadata?: Json
          notification_hash: string
          notification_key: string
          notification_model_version?: number
          notification_name: string
          notification_type_id: string
          notification_version: number
          occurred_at?: string
          outbox_model_version?: number
          payload?: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["notification_priority"]
          rendered_action_label?: string | null
          rendered_action_url?: string | null
          rendered_body?: string | null
          rendered_short_body?: string | null
          rendered_title?: string | null
          request_id?: string | null
          row_version?: number
          severity: Database["public"]["Enums"]["notification_severity"]
          source_event_id?: string | null
          source_id?: string | null
          source_job_id?: string | null
          source_schedule_id?: string | null
          source_type?: Database["public"]["Enums"]["notification_source_type"]
          status?: Database["public"]["Enums"]["notification_status"]
          subject_id?: string | null
          subject_type?: string | null
          template_hash?: string | null
          template_version_id?: string | null
          tenant_id?: string | null
          trace_id?: string | null
        }
        Update: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          aggregate_version?: number | null
          audit_model_version?: number
          authorization_model_version?: number
          cancelled_at?: string | null
          category?: Database["public"]["Enums"]["notification_category"]
          causation_id?: string | null
          correlation_id?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          created_by_user_id?: string | null
          deduplication_key?: string | null
          department_id?: string | null
          expires_at?: string | null
          facility_id?: string | null
          id?: string
          idempotency_key?: string | null
          job_model_version?: number
          locale?: string
          metadata?: Json
          notification_hash?: string
          notification_key?: string
          notification_model_version?: number
          notification_name?: string
          notification_type_id?: string
          notification_version?: number
          occurred_at?: string
          outbox_model_version?: number
          payload?: Json
          payload_hash?: string
          priority?: Database["public"]["Enums"]["notification_priority"]
          rendered_action_label?: string | null
          rendered_action_url?: string | null
          rendered_body?: string | null
          rendered_short_body?: string | null
          rendered_title?: string | null
          request_id?: string | null
          row_version?: number
          severity?: Database["public"]["Enums"]["notification_severity"]
          source_event_id?: string | null
          source_id?: string | null
          source_job_id?: string | null
          source_schedule_id?: string | null
          source_type?: Database["public"]["Enums"]["notification_source_type"]
          status?: Database["public"]["Enums"]["notification_status"]
          subject_id?: string | null
          subject_type?: string | null
          template_hash?: string | null
          template_version_id?: string | null
          tenant_id?: string | null
          trace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_notification_type_id_fkey"
            columns: ["notification_type_id"]
            isOneToOne: false
            referencedRelation: "notification_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_template_version_id_fkey"
            columns: ["template_version_id"]
            isOneToOne: false
            referencedRelation: "notification_template_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          facility_id: string | null
          id: string
          is_primary: boolean
          membership_type: Database["public"]["Enums"]["membership_type"]
          row_version: number
          status: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
          valid_from: string | null
          valid_to: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          facility_id?: string | null
          id?: string
          is_primary?: boolean
          membership_type?: Database["public"]["Enums"]["membership_type"]
          row_version?: number
          status?: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          facility_id?: string | null
          id?: string
          is_primary?: boolean
          membership_type?: Database["public"]["Enums"]["membership_type"]
          row_version?: number
          status?: Database["public"]["Enums"]["membership_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memberships_department_fk"
            columns: ["tenant_id", "facility_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["tenant_id", "facility_id", "id"]
          },
          {
            foreignKeyName: "memberships_facility_fk"
            columns: ["tenant_id", "facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "memberships_tenant_fk"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          account_name: string | null
          account_no: string | null
          bank_code: string | null
          bank_name: string | null
          code: string
          created_at: string
          enabled: boolean
          id: string
          instructions: string | null
          kind: string
          name: string
          phone: string | null
          sort_order: number
          updated_at: string
        }
        Insert: {
          account_name?: string | null
          account_no?: string | null
          bank_code?: string | null
          bank_name?: string | null
          code: string
          created_at?: string
          enabled?: boolean
          id?: string
          instructions?: string | null
          kind?: string
          name: string
          phone?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          account_no?: string | null
          bank_code?: string | null
          bank_name?: string | null
          code?: string
          created_at?: string
          enabled?: boolean
          id?: string
          instructions?: string | null
          kind?: string
          name?: string
          phone?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          code: string
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          module: string
          resource: string
          risk_level: Database["public"]["Enums"]["permission_risk"]
          status: Database["public"]["Enums"]["permission_status"]
          updated_at: string
        }
        Insert: {
          action: string
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          module: string
          resource: string
          risk_level?: Database["public"]["Enums"]["permission_risk"]
          status?: Database["public"]["Enums"]["permission_status"]
          updated_at?: string
        }
        Update: {
          action?: string
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          module?: string
          resource?: string
          risk_level?: Database["public"]["Enums"]["permission_risk"]
          status?: Database["public"]["Enums"]["permission_status"]
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department: string | null
          display_name: string | null
          id: string
          language: string
          phone: string | null
          theme: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          display_name?: string | null
          id: string
          language?: string
          phone?: string | null
          theme?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          display_name?: string | null
          id?: string
          language?: string
          phone?: string | null
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      reference_groups: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          key: string
          name: string
          sort_order: number
          status: string
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          key: string
          name: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          key?: string
          name?: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reference_groups_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_items: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          group_key: string
          id: string
          name: string
          sort_order: number
          status: string
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          group_key: string
          id?: string
          name: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          group_key?: string
          id?: string
          name?: string
          sort_order?: number
          status?: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reference_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_activities: {
        Row: {
          activity_date: string | null
          activity_type: Database["public"]["Enums"]["referral_activity_type"]
          created_at: string
          created_by: string | null
          description: string | null
          goal_id: string | null
          id: string
          location: string | null
          metadata: Json
          performer: string | null
          plan_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["referral_activity_status"]
          tenant_id: string
          title: string
          unit_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          activity_date?: string | null
          activity_type?: Database["public"]["Enums"]["referral_activity_type"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          goal_id?: string | null
          id?: string
          location?: string | null
          metadata?: Json
          performer?: string | null
          plan_id?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["referral_activity_status"]
          tenant_id: string
          title: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activity_date?: string | null
          activity_type?: Database["public"]["Enums"]["referral_activity_type"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          goal_id?: string | null
          id?: string
          location?: string | null
          metadata?: Json
          performer?: string | null
          plan_id?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["referral_activity_status"]
          tenant_id?: string
          title?: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_activities_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "referral_plan_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_activities_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "referral_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_activities_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_activities_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "referral_units"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_activity_goals: {
        Row: {
          activity_id: string
          created_at: string
          goal_id: string
          tenant_id: string
        }
        Insert: {
          activity_id: string
          created_at?: string
          goal_id: string
          tenant_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          goal_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_activity_goals_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "referral_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_activity_goals_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "referral_plan_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_activity_history: {
        Row: {
          action: string
          activity_id: string
          actor_id: string | null
          changed_at: string
          changes: Json
          id: string
          snapshot: Json | null
          tenant_id: string
        }
        Insert: {
          action: string
          activity_id: string
          actor_id?: string | null
          changed_at?: string
          changes?: Json
          id?: string
          snapshot?: Json | null
          tenant_id: string
        }
        Update: {
          action?: string
          activity_id?: string
          actor_id?: string | null
          changed_at?: string
          changes?: Json
          id?: string
          snapshot?: Json | null
          tenant_id?: string
        }
        Relationships: []
      }
      referral_plan_goals: {
        Row: {
          actual_value: number | null
          assignee: string | null
          created_at: string
          deadline: string | null
          description: string | null
          id: string
          plan_id: string
          progress_override_percent: number | null
          sort_order: number
          status: string
          target_value: number | null
          tenant_id: string
          title: string
          unit_of_measure: string | null
          updated_at: string
        }
        Insert: {
          actual_value?: number | null
          assignee?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          id?: string
          plan_id: string
          progress_override_percent?: number | null
          sort_order?: number
          status?: string
          target_value?: number | null
          tenant_id: string
          title: string
          unit_of_measure?: string | null
          updated_at?: string
        }
        Update: {
          actual_value?: number | null
          assignee?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          id?: string
          plan_id?: string
          progress_override_percent?: number | null
          sort_order?: number
          status?: string
          target_value?: number | null
          tenant_id?: string
          title?: string
          unit_of_measure?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_plan_goals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "referral_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_plan_goals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_plans: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          metadata: Json
          owner_user_id: string | null
          progress_override_percent: number | null
          row_version: number
          start_date: string | null
          status: Database["public"]["Enums"]["referral_plan_status"]
          tenant_id: string
          title: string
          unit_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          metadata?: Json
          owner_user_id?: string | null
          progress_override_percent?: number | null
          row_version?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["referral_plan_status"]
          tenant_id: string
          title: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          metadata?: Json
          owner_user_id?: string | null
          progress_override_percent?: number | null
          row_version?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["referral_plan_status"]
          tenant_id?: string
          title?: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_plans_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "referral_units"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_progress_overrides: {
        Row: {
          actor_id: string | null
          auto_value: number | null
          changed_at: string
          goal_id: string | null
          id: string
          new_value: number | null
          note: string | null
          plan_id: string
          previous_value: number | null
          scope: string
          tenant_id: string
        }
        Insert: {
          actor_id?: string | null
          auto_value?: number | null
          changed_at?: string
          goal_id?: string | null
          id?: string
          new_value?: number | null
          note?: string | null
          plan_id: string
          previous_value?: number | null
          scope: string
          tenant_id: string
        }
        Update: {
          actor_id?: string | null
          auto_value?: number | null
          changed_at?: string
          goal_id?: string | null
          id?: string
          new_value?: number | null
          note?: string | null
          plan_id?: string
          previous_value?: number | null
          scope?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_progress_overrides_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "referral_plan_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_progress_overrides_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "referral_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_recommendations: {
        Row: {
          assignee_user_id: string | null
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          id: string
          issued_at: string
          metadata: Json
          plan_id: string | null
          priority: Database["public"]["Enums"]["referral_recommendation_priority"]
          resolution_note: string | null
          resolved_at: string | null
          row_version: number
          status: Database["public"]["Enums"]["referral_recommendation_status"]
          tenant_id: string
          title: string
          unit_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assignee_user_id?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          plan_id?: string | null
          priority?: Database["public"]["Enums"]["referral_recommendation_priority"]
          resolution_note?: string | null
          resolved_at?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["referral_recommendation_status"]
          tenant_id: string
          title: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assignee_user_id?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          plan_id?: string | null
          priority?: Database["public"]["Enums"]["referral_recommendation_priority"]
          resolution_note?: string | null
          resolved_at?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["referral_recommendation_status"]
          tenant_id?: string
          title?: string
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_recommendations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "referral_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_recommendations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_recommendations_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "referral_units"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_status_history: {
        Row: {
          actor_id: string | null
          changed_at: string
          entity_id: string
          entity_type: string
          id: string
          new_status: string
          note: string | null
          previous_status: string | null
          tenant_id: string
        }
        Insert: {
          actor_id?: string | null
          changed_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_status: string
          note?: string | null
          previous_status?: string | null
          tenant_id: string
        }
        Update: {
          actor_id?: string | null
          changed_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_status?: string
          note?: string | null
          previous_status?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_status_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_units: {
        Row: {
          address: string | null
          code: string
          contact_person: string | null
          created_at: string
          created_by: string | null
          email: string | null
          facility_id: string | null
          id: string
          level: Database["public"]["Enums"]["referral_unit_level"]
          metadata: Json
          name: string
          parent_id: string | null
          phone: string | null
          province_code: string | null
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["referral_unit_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          code: string
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_id?: string | null
          id?: string
          level?: Database["public"]["Enums"]["referral_unit_level"]
          metadata?: Json
          name: string
          parent_id?: string | null
          phone?: string | null
          province_code?: string | null
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["referral_unit_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          code?: string
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_id?: string | null
          id?: string
          level?: Database["public"]["Enums"]["referral_unit_level"]
          metadata?: Json
          name?: string
          parent_id?: string | null
          phone?: string | null
          province_code?: string | null
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["referral_unit_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_units_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_units_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "referral_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_units_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      role_grant_rules: {
        Row: {
          created_at: string
          grantable_role_code: string
          grantor_role_code: string
          id: string
          max_scope_type: Database["public"]["Enums"]["permission_scope"]
          tenant_bounded: boolean
        }
        Insert: {
          created_at?: string
          grantable_role_code: string
          grantor_role_code: string
          id?: string
          max_scope_type: Database["public"]["Enums"]["permission_scope"]
          tenant_bounded?: boolean
        }
        Update: {
          created_at?: string
          grantable_role_code?: string
          grantor_role_code?: string
          id?: string
          max_scope_type?: Database["public"]["Enums"]["permission_scope"]
          tenant_bounded?: boolean
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          permission_id: string
          role_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          permission_id: string
          role_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          role_type: Database["public"]["Enums"]["role_type"]
          row_version: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status: Database["public"]["Enums"]["role_status"]
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          role_type: Database["public"]["Enums"]["role_type"]
          row_version?: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status?: Database["public"]["Enums"]["role_status"]
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          role_type?: Database["public"]["Enums"]["role_type"]
          row_version?: number
          scope_type?: Database["public"]["Enums"]["permission_scope"]
          status?: Database["public"]["Enums"]["role_status"]
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roles_tenant_fk"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          default_locale: string
          id: string
          metadata: Json
          name: string
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["tenant_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          default_locale?: string
          id?: string
          metadata?: Json
          name: string
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["tenant_status"]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          default_locale?: string
          id?: string
          metadata?: Json
          name?: string
          row_version?: number
          short_name?: string | null
          status?: Database["public"]["Enums"]["tenant_status"]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      training_applications: {
        Row: {
          address: string | null
          applicant_type: Database["public"]["Enums"]["training_applicant_type"]
          attachments: Json
          citizen_id: string | null
          citizen_issued_at: string | null
          citizen_issued_on: string | null
          class_id: string
          code: string
          contract_note: string | null
          contract_required: boolean
          contract_signed: boolean
          created_at: string
          date_of_birth: string | null
          email: string | null
          enrollment_id: string | null
          fee_amount: number
          full_name: string
          gender: Database["public"]["Enums"]["training_gender"] | null
          handed_over_at: string | null
          handed_over_by: string | null
          id: string
          internal_note: string | null
          job_title: string | null
          missing_documents: string[]
          note: string | null
          organization: string | null
          phone: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["training_application_status"]
          student_id: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          applicant_type?: Database["public"]["Enums"]["training_applicant_type"]
          attachments?: Json
          citizen_id?: string | null
          citizen_issued_at?: string | null
          citizen_issued_on?: string | null
          class_id: string
          code: string
          contract_note?: string | null
          contract_required?: boolean
          contract_signed?: boolean
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          enrollment_id?: string | null
          fee_amount?: number
          full_name: string
          gender?: Database["public"]["Enums"]["training_gender"] | null
          handed_over_at?: string | null
          handed_over_by?: string | null
          id?: string
          internal_note?: string | null
          job_title?: string | null
          missing_documents?: string[]
          note?: string | null
          organization?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["training_application_status"]
          student_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          applicant_type?: Database["public"]["Enums"]["training_applicant_type"]
          attachments?: Json
          citizen_id?: string | null
          citizen_issued_at?: string | null
          citizen_issued_on?: string | null
          class_id?: string
          code?: string
          contract_note?: string | null
          contract_required?: boolean
          contract_signed?: boolean
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          enrollment_id?: string | null
          fee_amount?: number
          full_name?: string
          gender?: Database["public"]["Enums"]["training_gender"] | null
          handed_over_at?: string | null
          handed_over_by?: string | null
          id?: string
          internal_note?: string | null
          job_title?: string | null
          missing_documents?: string[]
          note?: string | null
          organization?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["training_application_status"]
          student_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_applications_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_applications_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "training_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_applications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "training_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_applications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_attendance: {
        Row: {
          created_at: string
          created_by: string | null
          enrollment_id: string
          id: string
          note: string | null
          session_date: string | null
          session_number: number
          status: Database["public"]["Enums"]["training_attendance_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          id?: string
          note?: string | null
          session_date?: string | null
          session_number: number
          status?: Database["public"]["Enums"]["training_attendance_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          id?: string
          note?: string | null
          session_date?: string | null
          session_number?: number
          status?: Database["public"]["Enums"]["training_attendance_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_attendance_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "training_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_attendance_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_attendance_history: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          attendance_id: string | null
          class_id: string
          created_at: string
          enrollment_id: string
          id: string
          new_note: string | null
          new_status:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          previous_note: string | null
          previous_status:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          session_date: string | null
          session_number: number
          student_id: string
          tenant_id: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          attendance_id?: string | null
          class_id: string
          created_at?: string
          enrollment_id: string
          id?: string
          new_note?: string | null
          new_status?:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          previous_note?: string | null
          previous_status?:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          session_date?: string | null
          session_number: number
          student_id: string
          tenant_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          attendance_id?: string | null
          class_id?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          new_note?: string | null
          new_status?:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          previous_note?: string | null
          previous_status?:
            | Database["public"]["Enums"]["training_attendance_status"]
            | null
          session_date?: string | null
          session_number?: number
          student_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_attendance_history_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "training_attendance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_attendance_history_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_attendance_history_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "training_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_attendance_history_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "training_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_attendance_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_certificate_history: {
        Row: {
          certificate_id: string
          changed_at: string
          changed_by: string | null
          event_type: string
          from_status: string | null
          id: string
          reason: string | null
          snapshot: Json
          tenant_id: string
          to_status: string | null
        }
        Insert: {
          certificate_id: string
          changed_at?: string
          changed_by?: string | null
          event_type: string
          from_status?: string | null
          id?: string
          reason?: string | null
          snapshot?: Json
          tenant_id: string
          to_status?: string | null
        }
        Update: {
          certificate_id?: string
          changed_at?: string
          changed_by?: string | null
          event_type?: string
          from_status?: string | null
          id?: string
          reason?: string | null
          snapshot?: Json
          tenant_id?: string
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_certificate_history_certificate_id_fkey"
            columns: ["certificate_id"]
            isOneToOne: false
            referencedRelation: "training_certificates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_certificate_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_certificate_templates: {
        Row: {
          body_text: string
          created_at: string
          created_by: string | null
          footer_note: string | null
          header_title: string
          id: string
          intro_text: string
          is_default: boolean
          issuer_name: string | null
          issuer_title: string | null
          logo_url: string | null
          name: string
          primary_color: string
          signer_location: string | null
          signer_name: string | null
          signer_title: string | null
          subtitle: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body_text?: string
          created_at?: string
          created_by?: string | null
          footer_note?: string | null
          header_title?: string
          id?: string
          intro_text?: string
          is_default?: boolean
          issuer_name?: string | null
          issuer_title?: string | null
          logo_url?: string | null
          name: string
          primary_color?: string
          signer_location?: string | null
          signer_name?: string | null
          signer_title?: string | null
          subtitle?: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body_text?: string
          created_at?: string
          created_by?: string | null
          footer_note?: string | null
          header_title?: string
          id?: string
          intro_text?: string
          is_default?: boolean
          issuer_name?: string | null
          issuer_title?: string | null
          logo_url?: string | null
          name?: string
          primary_color?: string
          signer_location?: string | null
          signer_name?: string | null
          signer_title?: string | null
          subtitle?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_certificate_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_certificates: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          enrollment_id: string
          expire_at: string | null
          id: string
          issued_at: string
          metadata: Json
          revoke_reason: string | null
          revoked_at: string | null
          status: Database["public"]["Enums"]["training_certificate_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
          verification_hash: string
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          expire_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          revoke_reason?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["training_certificate_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          verification_hash: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          expire_at?: string | null
          id?: string
          issued_at?: string
          metadata?: Json
          revoke_reason?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["training_certificate_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          verification_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_certificates_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "training_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_certificates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_class_fees: {
        Row: {
          applicant_type: Database["public"]["Enums"]["training_applicant_type"]
          class_id: string
          contract_required: boolean
          created_at: string
          fee_amount: number
          id: string
          note: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          applicant_type: Database["public"]["Enums"]["training_applicant_type"]
          class_id: string
          contract_required?: boolean
          created_at?: string
          fee_amount?: number
          id?: string
          note?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          applicant_type?: Database["public"]["Enums"]["training_applicant_type"]
          class_id?: string
          contract_required?: boolean
          created_at?: string
          fee_amount?: number
          id?: string
          note?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_class_fees_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_class_fees_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_class_lecturers: {
        Row: {
          class_id: string
          created_at: string
          created_by: string | null
          id: string
          lecturer_id: string
          role: Database["public"]["Enums"]["training_class_lecturer_role"]
          tenant_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          lecturer_id: string
          role?: Database["public"]["Enums"]["training_class_lecturer_role"]
          tenant_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lecturer_id?: string
          role?: Database["public"]["Enums"]["training_class_lecturer_role"]
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_class_lecturers_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_class_lecturers_lecturer_id_fkey"
            columns: ["lecturer_id"]
            isOneToOne: false
            referencedRelation: "training_lecturers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_class_lecturers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_classes: {
        Row: {
          certificate_template_id: string | null
          code: string
          contract_template_id: string | null
          course_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          facility_id: string | null
          id: string
          lead_lecturer_id: string | null
          location: string | null
          metadata: Json
          min_quota: number
          mode: Database["public"]["Enums"]["training_class_mode"]
          name: string
          public_registration: boolean
          quota: number
          registration_deadline: string | null
          required_documents: string[]
          row_version: number
          schedule_note: string | null
          specialty_code: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["training_class_status"]
          tenant_id: string
          total_hours: number
          total_sessions: number
          tuition_fee: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          certificate_template_id?: string | null
          code: string
          contract_template_id?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          facility_id?: string | null
          id?: string
          lead_lecturer_id?: string | null
          location?: string | null
          metadata?: Json
          min_quota?: number
          mode?: Database["public"]["Enums"]["training_class_mode"]
          name: string
          public_registration?: boolean
          quota?: number
          registration_deadline?: string | null
          required_documents?: string[]
          row_version?: number
          schedule_note?: string | null
          specialty_code?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["training_class_status"]
          tenant_id: string
          total_hours?: number
          total_sessions?: number
          tuition_fee?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          certificate_template_id?: string | null
          code?: string
          contract_template_id?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          facility_id?: string | null
          id?: string
          lead_lecturer_id?: string | null
          location?: string | null
          metadata?: Json
          min_quota?: number
          mode?: Database["public"]["Enums"]["training_class_mode"]
          name?: string
          public_registration?: boolean
          quota?: number
          registration_deadline?: string | null
          required_documents?: string[]
          row_version?: number
          schedule_note?: string | null
          specialty_code?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["training_class_status"]
          tenant_id?: string
          total_hours?: number
          total_sessions?: number
          tuition_fee?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_classes_certificate_template_id_fkey"
            columns: ["certificate_template_id"]
            isOneToOne: false
            referencedRelation: "training_certificate_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_classes_contract_template_id_fkey"
            columns: ["contract_template_id"]
            isOneToOne: false
            referencedRelation: "training_certificate_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_classes_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_classes_lead_lecturer_id_fkey"
            columns: ["lead_lecturer_id"]
            isOneToOne: false
            referencedRelation: "training_lecturers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_classes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_courses: {
        Row: {
          code: string
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          name: string
          note: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["training_class_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          note?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["training_class_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          note?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["training_class_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_enrollments: {
        Row: {
          class_id: string
          created_at: string
          created_by: string | null
          enrolled_at: string
          id: string
          metadata: Json
          note: string | null
          row_version: number
          status: Database["public"]["Enums"]["training_enrollment_status"]
          student_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
          withdrew_at: string | null
        }
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string | null
          enrolled_at?: string
          id?: string
          metadata?: Json
          note?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["training_enrollment_status"]
          student_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          withdrew_at?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string | null
          enrolled_at?: string
          id?: string
          metadata?: Json
          note?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["training_enrollment_status"]
          student_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          withdrew_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "training_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_lecturers: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          facility_id: string | null
          full_name: string
          id: string
          metadata: Json
          phone: string | null
          row_version: number
          specialty: string | null
          status: Database["public"]["Enums"]["training_person_status"]
          tenant_id: string
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_id?: string | null
          full_name: string
          id?: string
          metadata?: Json
          phone?: string | null
          row_version?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["training_person_status"]
          tenant_id: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          facility_id?: string | null
          full_name?: string
          id?: string
          metadata?: Json
          phone?: string | null
          row_version?: number
          specialty?: string | null
          status?: Database["public"]["Enums"]["training_person_status"]
          tenant_id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_lecturers_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_lecturers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_payments: {
        Row: {
          amount: number
          application_id: string
          confirmed_by: string | null
          created_at: string
          currency: string
          external_id: string | null
          id: string
          paid_at: string | null
          payer_note: string | null
          provider: Database["public"]["Enums"]["training_payment_provider"]
          reference_code: string
          status: Database["public"]["Enums"]["training_payment_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          amount?: number
          application_id: string
          confirmed_by?: string | null
          created_at?: string
          currency?: string
          external_id?: string | null
          id?: string
          paid_at?: string | null
          payer_note?: string | null
          provider?: Database["public"]["Enums"]["training_payment_provider"]
          reference_code: string
          status?: Database["public"]["Enums"]["training_payment_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          application_id?: string
          confirmed_by?: string | null
          created_at?: string
          currency?: string
          external_id?: string | null
          id?: string
          paid_at?: string | null
          payer_note?: string | null
          provider?: Database["public"]["Enums"]["training_payment_provider"]
          reference_code?: string
          status?: Database["public"]["Enums"]["training_payment_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_payments_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "training_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_registration_fields: {
        Row: {
          created_at: string
          field_key: string
          help_text: string | null
          id: string
          label: string | null
          required: boolean
          sort_order: number
          tenant_id: string
          updated_at: string
          visible: boolean
        }
        Insert: {
          created_at?: string
          field_key: string
          help_text?: string | null
          id?: string
          label?: string | null
          required?: boolean
          sort_order?: number
          tenant_id: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          field_key?: string
          help_text?: string | null
          id?: string
          label?: string | null
          required?: boolean
          sort_order?: number
          tenant_id?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "training_registration_fields_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_results: {
        Row: {
          attendance_rate: number | null
          created_at: string
          created_by: string | null
          enrollment_id: string
          finalized_at: string | null
          grade: Database["public"]["Enums"]["training_result_grade"] | null
          id: string
          note: string | null
          passed: boolean
          row_version: number
          score: number | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          attendance_rate?: number | null
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          finalized_at?: string | null
          grade?: Database["public"]["Enums"]["training_result_grade"] | null
          id?: string
          note?: string | null
          passed?: boolean
          row_version?: number
          score?: number | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          attendance_rate?: number | null
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          finalized_at?: string | null
          grade?: Database["public"]["Enums"]["training_result_grade"] | null
          id?: string
          note?: string | null
          passed?: boolean
          row_version?: number
          score?: number | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "training_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_results_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_results_history: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          class_id: string
          created_at: string
          enrollment_id: string
          id: string
          new_attendance_rate: number | null
          new_finalized_at: string | null
          new_grade: Database["public"]["Enums"]["training_result_grade"] | null
          new_note: string | null
          new_passed: boolean | null
          new_score: number | null
          previous_attendance_rate: number | null
          previous_finalized_at: string | null
          previous_grade:
            | Database["public"]["Enums"]["training_result_grade"]
            | null
          previous_note: string | null
          previous_passed: boolean | null
          previous_score: number | null
          result_id: string | null
          student_id: string
          tenant_id: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          class_id: string
          created_at?: string
          enrollment_id: string
          id?: string
          new_attendance_rate?: number | null
          new_finalized_at?: string | null
          new_grade?:
            | Database["public"]["Enums"]["training_result_grade"]
            | null
          new_note?: string | null
          new_passed?: boolean | null
          new_score?: number | null
          previous_attendance_rate?: number | null
          previous_finalized_at?: string | null
          previous_grade?:
            | Database["public"]["Enums"]["training_result_grade"]
            | null
          previous_note?: string | null
          previous_passed?: boolean | null
          previous_score?: number | null
          result_id?: string | null
          student_id: string
          tenant_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          class_id?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          new_attendance_rate?: number | null
          new_finalized_at?: string | null
          new_grade?:
            | Database["public"]["Enums"]["training_result_grade"]
            | null
          new_note?: string | null
          new_passed?: boolean | null
          new_score?: number | null
          previous_attendance_rate?: number | null
          previous_finalized_at?: string | null
          previous_grade?:
            | Database["public"]["Enums"]["training_result_grade"]
            | null
          previous_note?: string | null
          previous_passed?: boolean | null
          previous_score?: number | null
          result_id?: string | null
          student_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_results_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_sessions: {
        Row: {
          class_id: string
          created_at: string
          created_by: string | null
          end_at: string
          facility_id: string | null
          id: string
          lecturer_id: string | null
          location: string | null
          metadata: Json
          notes: string | null
          session_no: number
          start_at: string
          status: Database["public"]["Enums"]["training_session_status"]
          tenant_id: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string | null
          end_at: string
          facility_id?: string | null
          id?: string
          lecturer_id?: string | null
          location?: string | null
          metadata?: Json
          notes?: string | null
          session_no?: number
          start_at: string
          status?: Database["public"]["Enums"]["training_session_status"]
          tenant_id: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string | null
          end_at?: string
          facility_id?: string | null
          id?: string
          lecturer_id?: string | null
          location?: string | null
          metadata?: Json
          notes?: string | null
          session_no?: number
          start_at?: string
          status?: Database["public"]["Enums"]["training_session_status"]
          tenant_id?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_sessions_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "training_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_lecturer_id_fkey"
            columns: ["lecturer_id"]
            isOneToOne: false
            referencedRelation: "training_lecturers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      training_students: {
        Row: {
          auth_user_id: string | null
          citizen_id: string | null
          code: string
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          department_id: string | null
          email: string | null
          facility_id: string | null
          full_name: string
          gender: Database["public"]["Enums"]["training_gender"]
          id: string
          job_title: string | null
          metadata: Json
          phone: string | null
          row_version: number
          status: Database["public"]["Enums"]["training_person_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          auth_user_id?: string | null
          citizen_id?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          department_id?: string | null
          email?: string | null
          facility_id?: string | null
          full_name: string
          gender?: Database["public"]["Enums"]["training_gender"]
          id?: string
          job_title?: string | null
          metadata?: Json
          phone?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["training_person_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auth_user_id?: string | null
          citizen_id?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          department_id?: string | null
          email?: string | null
          facility_id?: string | null
          full_name?: string
          gender?: Database["public"]["Enums"]["training_gender"]
          id?: string
          job_title?: string | null
          metadata?: Json
          phone?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["training_person_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_students_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_students_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_students_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          auth_user_id: string
          created_at: string
          created_by: string | null
          default_locale: string
          display_name: string
          email_normalized: string | null
          employee_code: string | null
          full_name: string | null
          id: string
          job_title: string | null
          metadata: Json
          phone: string | null
          professional_title: string | null
          row_version: number
          status: Database["public"]["Enums"]["user_profile_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          auth_user_id: string
          created_at?: string
          created_by?: string | null
          default_locale?: string
          display_name: string
          email_normalized?: string | null
          employee_code?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
          metadata?: Json
          phone?: string | null
          professional_title?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["user_profile_status"]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auth_user_id?: string
          created_at?: string
          created_by?: string | null
          default_locale?: string
          display_name?: string
          email_normalized?: string | null
          employee_code?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
          metadata?: Json
          phone?: string | null
          professional_title?: string | null
          row_version?: number
          status?: Database["public"]["Enums"]["user_profile_status"]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      user_role_assignments: {
        Row: {
          created_at: string
          created_by: string | null
          department_id: string | null
          facility_id: string | null
          grant_reason: string | null
          granted_by: string | null
          id: string
          is_primary: boolean
          role_id: string
          row_version: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status: Database["public"]["Enums"]["assignment_status"]
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
          user_id: string
          valid_from: string | null
          valid_to: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          facility_id?: string | null
          grant_reason?: string | null
          granted_by?: string | null
          id?: string
          is_primary?: boolean
          role_id: string
          row_version?: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status?: Database["public"]["Enums"]["assignment_status"]
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          facility_id?: string | null
          grant_reason?: string | null
          granted_by?: string | null
          id?: string
          is_primary?: boolean
          role_id?: string
          row_version?: number
          scope_type?: Database["public"]["Enums"]["permission_scope"]
          status?: Database["public"]["Enums"]["assignment_status"]
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ura_department_fk"
            columns: ["tenant_id", "facility_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["tenant_id", "facility_id", "id"]
          },
          {
            foreignKeyName: "ura_facility_fk"
            columns: ["tenant_id", "facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "ura_tenant_fk"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_role_assignments_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_role_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _can_manage_role: {
        Args: { p_is_system: boolean; p_tenant_id: string }
        Returns: boolean
      }
      acknowledge_background_job_cancellation: {
        Args: { p_job_id: string; p_lease_version: number; p_worker_id: string }
        Returns: undefined
      }
      admin_delete_department: { Args: { p_id: string }; Returns: undefined }
      admin_delete_facility: { Args: { p_id: string }; Returns: undefined }
      admin_delete_membership: { Args: { p_id: string }; Returns: undefined }
      admin_delete_tenant: { Args: { p_id: string }; Returns: undefined }
      admin_list_departments: {
        Args: { p_facility_id?: string; p_tenant_id?: string }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          department_type: Database["public"]["Enums"]["department_type"]
          depth: number
          facility_id: string
          id: string
          metadata: Json
          name: string
          parent_department_id: string | null
          path: string
          row_version: number
          short_name: string | null
          sort_order: number
          status: Database["public"]["Enums"]["department_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "departments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_facilities: {
        Args: { p_tenant_id?: string }
        Returns: {
          address: Json | null
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          facility_type: Database["public"]["Enums"]["facility_type"]
          id: string
          metadata: Json
          name: string
          phone: string | null
          province_code: string | null
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["facility_status"]
          tenant_id: string
          timezone: string
          updated_at: string
          updated_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "facilities"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_memberships: {
        Args: { p_tenant_id?: string; p_user_id?: string }
        Returns: {
          created_at: string
          created_by: string | null
          department_id: string | null
          facility_id: string | null
          id: string
          is_primary: boolean
          membership_type: Database["public"]["Enums"]["membership_type"]
          row_version: number
          status: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
          valid_from: string | null
          valid_to: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "organization_memberships"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_tenants: {
        Args: never
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          default_locale: string
          id: string
          metadata: Json
          name: string
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["tenant_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "tenants"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_set_user_profile_status: {
        Args: {
          p_expected_version: number
          p_profile_id: string
          p_status: Database["public"]["Enums"]["user_profile_status"]
        }
        Returns: {
          auth_user_id: string
          created_at: string
          created_by: string | null
          default_locale: string
          display_name: string
          email_normalized: string | null
          employee_code: string | null
          full_name: string | null
          id: string
          job_title: string | null
          metadata: Json
          phone: string | null
          professional_title: string | null
          row_version: number
          status: Database["public"]["Enums"]["user_profile_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "user_profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_update_user_profile: {
        Args: {
          p_display_name: string
          p_expected_version: number
          p_full_name: string
          p_job_title: string
          p_phone: string
          p_profile_id: string
        }
        Returns: {
          auth_user_id: string
          created_at: string
          created_by: string | null
          default_locale: string
          display_name: string
          email_normalized: string | null
          employee_code: string | null
          full_name: string | null
          id: string
          job_title: string | null
          metadata: Json
          phone: string | null
          professional_title: string | null
          row_version: number
          status: Database["public"]["Enums"]["user_profile_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "user_profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_upsert_department: {
        Args: {
          p_code: string
          p_department_type?: Database["public"]["Enums"]["department_type"]
          p_facility_id: string
          p_id: string
          p_name: string
          p_parent_department_id?: string
          p_short_name?: string
          p_sort_order?: number
          p_status?: Database["public"]["Enums"]["department_status"]
          p_tenant_id: string
        }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          department_type: Database["public"]["Enums"]["department_type"]
          depth: number
          facility_id: string
          id: string
          metadata: Json
          name: string
          parent_department_id: string | null
          path: string
          row_version: number
          short_name: string | null
          sort_order: number
          status: Database["public"]["Enums"]["department_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "departments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_upsert_facility: {
        Args: {
          p_code: string
          p_email?: string
          p_facility_type?: Database["public"]["Enums"]["facility_type"]
          p_id: string
          p_name: string
          p_phone?: string
          p_province_code?: string
          p_short_name?: string
          p_status?: Database["public"]["Enums"]["facility_status"]
          p_tenant_id: string
          p_timezone?: string
        }
        Returns: {
          address: Json | null
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          facility_type: Database["public"]["Enums"]["facility_type"]
          id: string
          metadata: Json
          name: string
          phone: string | null
          province_code: string | null
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["facility_status"]
          tenant_id: string
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "facilities"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_upsert_membership: {
        Args: {
          p_department_id?: string
          p_facility_id?: string
          p_id: string
          p_is_primary?: boolean
          p_membership_type?: Database["public"]["Enums"]["membership_type"]
          p_status?: Database["public"]["Enums"]["membership_status"]
          p_tenant_id: string
          p_user_id: string
          p_valid_from?: string
          p_valid_to?: string
        }
        Returns: {
          created_at: string
          created_by: string | null
          department_id: string | null
          facility_id: string | null
          id: string
          is_primary: boolean
          membership_type: Database["public"]["Enums"]["membership_type"]
          row_version: number
          status: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
          valid_from: string | null
          valid_to: string | null
        }
        SetofOptions: {
          from: "*"
          to: "organization_memberships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_upsert_tenant: {
        Args: {
          p_code: string
          p_default_locale?: string
          p_id: string
          p_name: string
          p_short_name?: string
          p_status?: Database["public"]["Enums"]["tenant_status"]
          p_timezone?: string
        }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          default_locale: string
          id: string
          metadata: Json
          name: string
          row_version: number
          short_name: string | null
          status: Database["public"]["Enums"]["tenant_status"]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "tenants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      append_audit_event: {
        Args: {
          p_action: string
          p_actor_type?: Database["public"]["Enums"]["audit_actor_type"]
          p_actor_user_id?: string
          p_after?: Json
          p_before?: Json
          p_causation_id?: string
          p_change_summary?: string
          p_client_ip_hash?: string
          p_correlation_id?: string
          p_department_id?: string
          p_event_category: Database["public"]["Enums"]["audit_event_category"]
          p_event_type: string
          p_facility_id?: string
          p_metadata?: Json
          p_outcome: Database["public"]["Enums"]["audit_outcome"]
          p_request_id?: string
          p_request_method?: string
          p_request_route?: string
          p_resource_id?: string
          p_resource_name?: string
          p_resource_type?: string
          p_session_hash?: string
          p_severity: Database["public"]["Enums"]["audit_severity"]
          p_subject_id?: string
          p_subject_type?: string
          p_tenant_id?: string
          p_user_agent?: string
        }
        Returns: string
      }
      archive_notification: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      archive_notifications_bulk: {
        Args: { p_notification_ids: string[] }
        Returns: number
      }
      assignment_is_effective: {
        Args: { p_assignment_id: string }
        Returns: boolean
      }
      assignment_is_valid: {
        Args: {
          p_status: Database["public"]["Enums"]["assignment_status"]
          p_valid_from: string
          p_valid_to: string
        }
        Returns: boolean
      }
      audit_export_request_create: {
        Args: { p_filter: Json; p_reason: string; p_tenant_id: string }
        Returns: {
          filter_json: Json
          id: string
          notes: string | null
          reason: string | null
          requested_at: string
          requested_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["audit_export_status"]
          tenant_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "audit_export_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      audit_export_request_resolve: {
        Args: {
          p_id: string
          p_new_status: Database["public"]["Enums"]["audit_export_status"]
          p_notes: string
        }
        Returns: {
          filter_json: Json
          id: string
          notes: string | null
          reason: string | null
          requested_at: string
          requested_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["audit_export_status"]
          tenant_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "audit_export_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      audit_genesis_hash: { Args: never; Returns: string }
      audit_model_version: { Args: never; Returns: number }
      audit_retention_policy_delete: {
        Args: { p_id: string }
        Returns: undefined
      }
      audit_retention_policy_upsert: {
        Args: {
          p_description: string
          p_event_category: Database["public"]["Enums"]["audit_event_category"]
          p_id: string
          p_legal_hold: boolean
          p_min_retention_days: number
          p_status: Database["public"]["Enums"]["audit_retention_status"]
          p_tenant_id: string
        }
        Returns: {
          created_at: string
          description: string | null
          event_category:
            | Database["public"]["Enums"]["audit_event_category"]
            | null
          id: string
          legal_hold: boolean
          min_retention_days: number
          status: Database["public"]["Enums"]["audit_retention_status"]
          tenant_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "audit_retention_policies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      authorization_model_version: { Args: never; Returns: number }
      background_job_model_version: { Args: never; Returns: number }
      begin_background_worker_drain: {
        Args: { p_worker_id: string }
        Returns: undefined
      }
      calculate_background_job_payload_hash: {
        Args: { p: Json }
        Returns: string
      }
      calculate_notification_hash: {
        Args: { p_envelope: Json }
        Returns: string
      }
      calculate_notification_payload_hash: {
        Args: { p_payload: Json }
        Returns: string
      }
      can_grant_role: {
        Args: {
          p_grantable_role_code: string
          p_target_department_id: string
          p_target_facility_id: string
          p_target_scope: Database["public"]["Enums"]["permission_scope"]
          p_target_tenant_id: string
        }
        Returns: boolean
      }
      can_view_document: {
        Args: { _document_id: string; _tenant_id: string }
        Returns: boolean
      }
      cancel_notification: {
        Args: { p_notification_id: string; p_reason: string }
        Returns: undefined
      }
      canonicalize_audit_json: { Args: { p_input: Json }; Returns: string }
      canonicalize_background_job_json: { Args: { p: Json }; Returns: string }
      canonicalize_notification_json: {
        Args: { p_input: Json }
        Returns: string
      }
      claim_background_jobs: {
        Args: {
          p_batch_size?: number
          p_lease_seconds?: number
          p_worker_id: string
        }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          attempt_count: number
          audit_model_version: number
          authorization_model_version: number
          available_at: string
          cancelled_at: string | null
          causation_id: string | null
          claimed_at: string | null
          claimed_by_worker_id: string | null
          completed_at: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          dead_lettered_at: string | null
          deadline_at: string | null
          deduplication_key: string | null
          department_id: string | null
          dependency_mode: string | null
          facility_id: string | null
          failed_at: string | null
          headers: Json
          id: string
          idempotency_key: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          lease_version: number
          max_attempts: number
          metadata: Json
          outbox_model_version: number
          parent_job_id: string | null
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["background_job_priority"]
          progress_message: string | null
          progress_percent: number | null
          queue_name: string
          replayed_from_job_id: string | null
          request_id: string | null
          result_hash: string | null
          result_summary: Json | null
          root_job_id: string | null
          row_version: number
          scheduled_for: string | null
          source_event_id: string | null
          source_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["background_job_source_type"]
          started_at: string | null
          status: Database["public"]["Enums"]["background_job_status"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          trace_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_integration_events: {
        Args: {
          p_batch_size?: number
          p_lease_seconds?: number
          p_worker_id: string
        }
        Returns: {
          actor_auth_user_id: string | null
          actor_user_id: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts: number
          available_at: string
          causation_id: string | null
          claimed_at: string | null
          claimed_by: string | null
          classification: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id: string | null
          dead_lettered_at: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id: string | null
          failed_at: string | null
          id: string
          last_error_code: string | null
          last_error_message: string | null
          lease_expires_at: string | null
          max_attempts: number
          metadata: Json
          next_retry_at: string | null
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at: string
          request_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at: string | null
          tenant_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_outbox_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      complete_background_job: {
        Args: {
          p_job_id: string
          p_lease_version: number
          p_result_code?: string
          p_result_summary?: Json
          p_worker_id: string
        }
        Returns: undefined
      }
      complete_integration_event: {
        Args: {
          p_duration_ms?: number
          p_event_id: string
          p_metadata?: Json
          p_worker_id: string
        }
        Returns: undefined
      }
      create_notification: {
        Args: {
          p_action_url?: string
          p_causation_id?: string
          p_channels_hint?: Database["public"]["Enums"]["notification_channel"][]
          p_correlation_id?: string
          p_deduplication_key?: string
          p_department_id?: string
          p_facility_id?: string
          p_idempotency_key?: string
          p_locale?: string
          p_metadata?: Json
          p_notification_key: string
          p_payload?: Json
          p_recipient_user_id: string
          p_source_event_id?: string
          p_source_job_id?: string
          p_source_type?: Database["public"]["Enums"]["notification_source_type"]
          p_tenant_id?: string
        }
        Returns: Json
      }
      current_application_user_id: { Args: never; Returns: string }
      current_primary_tenant_id: { Args: never; Returns: string }
      current_student_class_ids: { Args: never; Returns: string[] }
      current_student_enrollment_ids: { Args: never; Returns: string[] }
      current_student_ids: { Args: never; Returns: string[] }
      current_tenant_ids: { Args: never; Returns: string[] }
      current_user_permission_codes: { Args: never; Returns: string[] }
      current_user_role_codes: { Args: never; Returns: string[] }
      enqueue_background_job: {
        Args: {
          p_actor_user_id?: string
          p_aggregate_id?: string
          p_aggregate_type?: string
          p_causation_id?: string
          p_correlation_id?: string
          p_deadline_at?: string
          p_deduplication_key?: string
          p_department_id?: string
          p_facility_id?: string
          p_headers?: Json
          p_idempotency_key?: string
          p_job_key: string
          p_max_attempts?: number
          p_metadata?: Json
          p_payload?: Json
          p_priority?: Database["public"]["Enums"]["background_job_priority"]
          p_queue_name?: string
          p_scheduled_for?: string
          p_source_event_id?: string
          p_source_schedule_id?: string
          p_source_type?: Database["public"]["Enums"]["background_job_source_type"]
          p_tenant_id?: string
        }
        Returns: Json
      }
      enqueue_integration_event: {
        Args: {
          p_actor_user_id?: string
          p_aggregate_id: string
          p_aggregate_type: string
          p_causation_id?: string
          p_correlation_id?: string
          p_department_id?: string
          p_event_type: string
          p_event_version: number
          p_facility_id?: string
          p_max_attempts?: number
          p_metadata?: Json
          p_payload?: Json
          p_priority?: Database["public"]["Enums"]["integration_event_priority"]
          p_request_id?: string
          p_tenant_id?: string
        }
        Returns: string
      }
      fail_background_job: {
        Args: {
          p_error_code: string
          p_error_summary: string
          p_job_id: string
          p_lease_version: number
          p_retry_after_seconds?: number
          p_retryable: boolean
          p_worker_id: string
        }
        Returns: undefined
      }
      fail_integration_event: {
        Args: {
          p_duration_ms?: number
          p_error_code: string
          p_error_message: string
          p_event_id: string
          p_metadata?: Json
          p_retry_in_seconds?: number
          p_worker_id: string
        }
        Returns: undefined
      }
      get_audit_event: {
        Args: { p_id: string }
        Returns: {
          action: string
          actor_auth_user_id: string | null
          actor_display_name_snapshot: string | null
          actor_permissions_snapshot: Json
          actor_roles_snapshot: Json
          actor_type: Database["public"]["Enums"]["audit_actor_type"]
          actor_user_id: string | null
          after_json: Json
          audit_model_version: number
          authorization_model_version: number
          before_json: Json
          causation_id: string | null
          change_summary: string | null
          client_ip_hash: string | null
          correlation_id: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["audit_event_category"]
          event_hash: string
          event_type: string
          facility_id: string | null
          id: string
          metadata: Json
          occurred_at: string
          outcome: Database["public"]["Enums"]["audit_outcome"]
          previous_hash: string
          recorded_at: string
          request_id: string | null
          request_method: string | null
          request_route: string | null
          resource_id: string | null
          resource_name_snapshot: string | null
          resource_type: string | null
          session_hash: string | null
          severity: Database["public"]["Enums"]["audit_severity"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          user_agent_summary: string | null
        }
        SetofOptions: {
          from: "*"
          to: "audit_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_audit_events: {
        Args: {
          p_actor_user_id?: string
          p_category?: Database["public"]["Enums"]["audit_event_category"]
          p_event_type?: string
          p_from?: string
          p_limit?: number
          p_offset?: number
          p_resource_id?: string
          p_resource_type?: string
          p_severity?: Database["public"]["Enums"]["audit_severity"]
          p_tenant_id?: string
          p_to?: string
        }
        Returns: {
          action: string
          actor_auth_user_id: string | null
          actor_display_name_snapshot: string | null
          actor_permissions_snapshot: Json
          actor_roles_snapshot: Json
          actor_type: Database["public"]["Enums"]["audit_actor_type"]
          actor_user_id: string | null
          after_json: Json
          audit_model_version: number
          authorization_model_version: number
          before_json: Json
          causation_id: string | null
          change_summary: string | null
          client_ip_hash: string | null
          correlation_id: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["audit_event_category"]
          event_hash: string
          event_type: string
          facility_id: string | null
          id: string
          metadata: Json
          occurred_at: string
          outcome: Database["public"]["Enums"]["audit_outcome"]
          previous_hash: string
          recorded_at: string
          request_id: string | null
          request_method: string | null
          request_route: string | null
          resource_id: string | null
          resource_name_snapshot: string | null
          resource_type: string | null
          session_hash: string | null
          severity: Database["public"]["Enums"]["audit_severity"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          user_agent_summary: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "audit_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_audit_statistics: {
        Args: { p_from?: string; p_tenant_id?: string; p_to?: string }
        Returns: Json
      }
      get_background_dead_letters: {
        Args: { p_limit?: number }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          attempt_count: number
          audit_model_version: number
          authorization_model_version: number
          available_at: string
          cancelled_at: string | null
          causation_id: string | null
          claimed_at: string | null
          claimed_by_worker_id: string | null
          completed_at: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          dead_lettered_at: string | null
          deadline_at: string | null
          deduplication_key: string | null
          department_id: string | null
          dependency_mode: string | null
          facility_id: string | null
          failed_at: string | null
          headers: Json
          id: string
          idempotency_key: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          lease_version: number
          max_attempts: number
          metadata: Json
          outbox_model_version: number
          parent_job_id: string | null
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["background_job_priority"]
          progress_message: string | null
          progress_percent: number | null
          queue_name: string
          replayed_from_job_id: string | null
          request_id: string | null
          result_hash: string | null
          result_summary: Json | null
          root_job_id: string | null
          row_version: number
          scheduled_for: string | null
          source_event_id: string | null
          source_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["background_job_source_type"]
          started_at: string | null
          status: Database["public"]["Enums"]["background_job_status"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          trace_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_job_attempts: {
        Args: { p_job_id: string }
        Returns: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_code: string | null
          error_summary: string | null
          exit_signal: string | null
          finished_at: string | null
          heartbeat_at: string | null
          host_fingerprint: string | null
          id: string
          job_id: string
          lease_version: number
          result_code: string | null
          result_hash: string | null
          result_summary: Json | null
          retry_after: string | null
          runtime_name: string | null
          runtime_version: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["background_attempt_status"]
          tenant_id: string | null
          timeout_seconds: number | null
          worker_id: string | null
          worker_instance_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "background_job_attempts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_job_by_id: {
        Args: { p_job_id: string }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          attempt_count: number
          audit_model_version: number
          authorization_model_version: number
          available_at: string
          cancelled_at: string | null
          causation_id: string | null
          claimed_at: string | null
          claimed_by_worker_id: string | null
          completed_at: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          dead_lettered_at: string | null
          deadline_at: string | null
          deduplication_key: string | null
          department_id: string | null
          dependency_mode: string | null
          facility_id: string | null
          failed_at: string | null
          headers: Json
          id: string
          idempotency_key: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          lease_version: number
          max_attempts: number
          metadata: Json
          outbox_model_version: number
          parent_job_id: string | null
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["background_job_priority"]
          progress_message: string | null
          progress_percent: number | null
          queue_name: string
          replayed_from_job_id: string | null
          request_id: string | null
          result_hash: string | null
          result_summary: Json | null
          root_job_id: string | null
          row_version: number
          scheduled_for: string | null
          source_event_id: string | null
          source_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["background_job_source_type"]
          started_at: string | null
          status: Database["public"]["Enums"]["background_job_status"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          trace_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_background_job_registry: {
        Args: never
        Returns: {
          category: Database["public"]["Enums"]["background_job_category"]
          contains_sensitive_data: boolean
          created_at: string
          default_max_attempts: number
          default_priority: Database["public"]["Enums"]["background_job_priority"]
          default_queue: string
          default_timeout_seconds: number
          description: string | null
          handler_contract_version: number
          heartbeat_interval_seconds: number
          id: string
          initial_retry_delay_seconds: number
          input_schema_hash: string
          input_schema_json: Json
          is_active: boolean
          is_internal: boolean
          job_key: string
          job_name: string
          job_version: number
          lease_seconds: number
          max_concurrency_global: number
          max_concurrency_per_facility: number | null
          max_concurrency_per_tenant: number
          max_retry_delay_seconds: number
          output_schema_hash: string
          output_schema_json: Json
          payload_classification: Database["public"]["Enums"]["background_job_classification"]
          row_version: number
          supports_cancellation: boolean
          supports_progress: boolean
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_job_types"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_job_statistics: {
        Args: { p_tenant_id?: string }
        Returns: Json
      }
      get_background_jobs: {
        Args: {
          p_from?: string
          p_job_key?: string
          p_limit?: number
          p_offset?: number
          p_queue_name?: string
          p_status?: Database["public"]["Enums"]["background_job_status"]
          p_tenant_id?: string
          p_to?: string
        }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          aggregate_version: number | null
          attempt_count: number
          audit_model_version: number
          authorization_model_version: number
          available_at: string
          cancelled_at: string | null
          causation_id: string | null
          claimed_at: string | null
          claimed_by_worker_id: string | null
          completed_at: string | null
          correlation_id: string | null
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          dead_lettered_at: string | null
          deadline_at: string | null
          deduplication_key: string | null
          department_id: string | null
          dependency_mode: string | null
          facility_id: string | null
          failed_at: string | null
          headers: Json
          id: string
          idempotency_key: string | null
          job_category: Database["public"]["Enums"]["background_job_category"]
          job_hash: string
          job_key: string
          job_model_version: number
          job_name: string
          job_type_id: string
          job_version: number
          last_error_code: string | null
          last_error_summary: string | null
          lease_expires_at: string | null
          lease_version: number
          max_attempts: number
          metadata: Json
          outbox_model_version: number
          parent_job_id: string | null
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["background_job_priority"]
          progress_message: string | null
          progress_percent: number | null
          queue_name: string
          replayed_from_job_id: string | null
          request_id: string | null
          result_hash: string | null
          result_summary: Json | null
          root_job_id: string | null
          row_version: number
          scheduled_for: string | null
          source_event_id: string | null
          source_id: string | null
          source_schedule_id: string | null
          source_type: Database["public"]["Enums"]["background_job_source_type"]
          started_at: string | null
          status: Database["public"]["Enums"]["background_job_status"]
          subject_id: string | null
          subject_type: string | null
          tenant_id: string | null
          trace_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_runtime_health: { Args: never; Returns: Json }
      get_background_schedule_firings: {
        Args: { p_limit?: number; p_schedule_id: string }
        Returns: {
          created_at: string
          error_code: string | null
          error_summary: string | null
          id: string
          job_id: string | null
          materialized_at: string
          misfire_delay_seconds: number | null
          misfire_detected: boolean
          schedule_id: string
          scheduled_occurrence_at: string
          skip_reason: string | null
          status: Database["public"]["Enums"]["background_schedule_firing_status"]
          tenant_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "background_schedule_firings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_schedules: {
        Args: { p_tenant_id?: string }
        Returns: {
          created_at: string
          created_by_auth_user_id: string | null
          created_by_user_id: string | null
          cron_expression: string | null
          deduplication_template: string | null
          department_id: string | null
          end_at: string | null
          facility_id: string | null
          headers: Json
          id: string
          idempotency_template: string | null
          interval_seconds: number | null
          is_active: boolean
          job_key: string
          job_type_id: string
          last_failure_at: string | null
          last_run_at: string | null
          last_success_at: string | null
          max_catch_up_runs: number
          max_runs: number | null
          metadata: Json
          misfire_policy: Database["public"]["Enums"]["background_schedule_misfire_policy"]
          next_run_at: string | null
          overlap_policy: Database["public"]["Enums"]["background_schedule_overlap_policy"]
          paused_at: string | null
          paused_by_user_id: string | null
          payload: Json
          priority: Database["public"]["Enums"]["background_job_priority"]
          queue_name: string
          row_version: number
          run_at: string | null
          run_count: number
          schedule_key: string
          schedule_name: string
          schedule_type: Database["public"]["Enums"]["background_schedule_type"]
          start_at: string | null
          tenant_id: string | null
          timezone_name: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_job_schedules"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_background_worker_health: { Args: never; Returns: Json }
      get_background_workers: {
        Args: never
        Returns: {
          application_version: string | null
          created_at: string
          current_claimed_count: number
          deployment_id: string | null
          draining_at: string | null
          environment_name: string | null
          host_fingerprint: string | null
          id: string
          last_heartbeat_at: string | null
          max_concurrency: number
          metadata: Json
          row_version: number
          runtime_name: string | null
          runtime_version: string | null
          started_at: string
          status: Database["public"]["Enums"]["background_worker_status"]
          stopped_at: string | null
          supported_job_keys: string[]
          supported_queues: string[]
          updated_at: string
          worker_instance_id: string
          worker_name: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_workers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_current_access_context: { Args: never; Returns: Json }
      get_integration_delivery_attempts: {
        Args: { p_event_id: string }
        Returns: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_code: string | null
          error_message: string | null
          event_id: string
          finished_at: string | null
          id: string
          metadata: Json
          started_at: string
          status: Database["public"]["Enums"]["integration_delivery_status"]
          worker_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_delivery_attempts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_integration_event: {
        Args: { p_id: string }
        Returns: {
          actor_auth_user_id: string | null
          actor_user_id: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts: number
          available_at: string
          causation_id: string | null
          claimed_at: string | null
          claimed_by: string | null
          classification: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id: string | null
          dead_lettered_at: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id: string | null
          failed_at: string | null
          id: string
          last_error_code: string | null
          last_error_message: string | null
          lease_expires_at: string | null
          max_attempts: number
          metadata: Json
          next_retry_at: string | null
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at: string
          request_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "integration_outbox_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_integration_event_registry: {
        Args: never
        Returns: {
          aggregate_type: string
          category: Database["public"]["Enums"]["integration_event_category"]
          classification: Database["public"]["Enums"]["integration_event_classification"]
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          payload_schema: Json
          status: string
          type_code: string
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_event_types"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_integration_events: {
        Args: {
          p_aggregate_id?: string
          p_aggregate_type?: string
          p_event_type?: string
          p_from?: string
          p_limit?: number
          p_offset?: number
          p_status?: Database["public"]["Enums"]["integration_event_status"]
          p_tenant_id?: string
          p_to?: string
        }
        Returns: {
          actor_auth_user_id: string | null
          actor_user_id: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts: number
          available_at: string
          causation_id: string | null
          claimed_at: string | null
          claimed_by: string | null
          classification: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id: string | null
          dead_lettered_at: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id: string | null
          failed_at: string | null
          id: string
          last_error_code: string | null
          last_error_message: string | null
          lease_expires_at: string | null
          max_attempts: number
          metadata: Json
          next_retry_at: string | null
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at: string
          request_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at: string | null
          tenant_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_outbox_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_integration_statistics: {
        Args: { p_from?: string; p_tenant_id?: string; p_to?: string }
        Returns: Json
      }
      get_notification_by_id: {
        Args: { p_id: string }
        Returns: {
          category: Database["public"]["Enums"]["notification_category"]
          correlation_id: string
          created_at: string
          expires_at: string
          is_archived: boolean
          is_read: boolean
          locale: string
          notification_id: string
          notification_key: string
          priority: Database["public"]["Enums"]["notification_priority"]
          rendered_action_label: string
          rendered_action_url: string
          rendered_body: string
          rendered_short_body: string
          rendered_title: string
          severity: Database["public"]["Enums"]["notification_severity"]
          status: Database["public"]["Enums"]["notification_status"]
          tenant_id: string
        }[]
      }
      get_notification_delivery_summary: {
        Args: { p_notification_id: string }
        Returns: Json
      }
      get_notification_preferences: {
        Args: never
        Returns: {
          allow_mandatory_override: boolean
          allow_urgent_bypass: boolean
          created_at: string
          digest_day_of_week: number | null
          digest_mode: Database["public"]["Enums"]["notification_digest_mode"]
          digest_time: string | null
          email_enabled: boolean
          id: string
          in_app_enabled: boolean
          notification_category:
            | Database["public"]["Enums"]["notification_category"]
            | null
          notification_key: string | null
          push_enabled: boolean
          quiet_hours_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          row_version: number
          sms_enabled: boolean
          tenant_id: string | null
          timezone_name: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notification_preferences"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_notification_statistics: {
        Args: { p_tenant_id?: string }
        Returns: Json
      }
      get_notification_tenant_policy: {
        Args: { p_tenant_id: string }
        Returns: {
          allow_email: boolean
          allow_push: boolean
          allow_sms: boolean
          created_at: string
          critical_bypass_quiet_hours: boolean
          default_digest_mode: Database["public"]["Enums"]["notification_digest_mode"]
          default_email_enabled: boolean
          default_in_app_enabled: boolean
          default_locale: string
          default_push_enabled: boolean
          default_sms_enabled: boolean
          default_timezone_name: string
          digest_enabled: boolean
          id: string
          mandatory_in_app_for_security: boolean
          mandatory_in_app_for_system: boolean
          max_external_deliveries_per_user_per_hour: number
          max_notifications_per_user_per_hour: number
          quiet_hours_default_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          row_version: number
          tenant_id: string
          updated_at: string
          urgent_bypass_quiet_hours: boolean
        }
        SetofOptions: {
          from: "*"
          to: "notification_tenant_policies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_notification_type_registry: {
        Args: never
        Returns: {
          allows_user_opt_out: boolean
          category: Database["public"]["Enums"]["notification_category"]
          contains_sensitive_data: boolean
          created_at: string
          deduplication_window_seconds: number | null
          default_channels: Database["public"]["Enums"]["notification_channel"][]
          default_expiration_seconds: number | null
          default_priority: Database["public"]["Enums"]["notification_priority"]
          default_severity: Database["public"]["Enums"]["notification_severity"]
          description: string | null
          id: string
          is_active: boolean
          is_internal: boolean
          is_mandatory: boolean
          mandatory_channels: Database["public"]["Enums"]["notification_channel"][]
          notification_key: string | null
          notification_name: string
          notification_version: number
          payload_classification: Database["public"]["Enums"]["notification_classification"]
          payload_schema_hash: string | null
          payload_schema_json: Json
          row_version: number
          supports_digest: boolean
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notification_types"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_notification_unread_count: {
        Args: { p_tenant_id?: string }
        Returns: number
      }
      get_notifications: {
        Args: {
          p_category?: Database["public"]["Enums"]["notification_category"]
          p_from?: string
          p_is_archived?: boolean
          p_is_read?: boolean
          p_limit?: number
          p_offset?: number
          p_priority?: Database["public"]["Enums"]["notification_priority"]
          p_severity?: Database["public"]["Enums"]["notification_severity"]
          p_status?: Database["public"]["Enums"]["notification_status"]
          p_tenant_id?: string
          p_to?: string
        }
        Returns: {
          archived_at: string
          category: Database["public"]["Enums"]["notification_category"]
          correlation_id: string
          created_at: string
          expires_at: string
          is_archived: boolean
          is_read: boolean
          locale: string
          notification_id: string
          notification_key: string
          priority: Database["public"]["Enums"]["notification_priority"]
          read_at: string
          rendered_action_label: string
          rendered_action_url: string
          rendered_short_body: string
          rendered_title: string
          severity: Database["public"]["Enums"]["notification_severity"]
          status: Database["public"]["Enums"]["notification_status"]
          tenant_id: string
        }[]
      }
      grant_user_role_assignment: {
        Args: {
          p_department_id: string
          p_facility_id: string
          p_grant_reason?: string
          p_role_code: string
          p_scope_type: Database["public"]["Enums"]["permission_scope"]
          p_target_user_id: string
          p_tenant_id: string
          p_valid_from?: string
          p_valid_to?: string
        }
        Returns: string
      }
      has_all_permissions: {
        Args: { p_permission_codes: string[] }
        Returns: boolean
      }
      has_any_permission: {
        Args: { p_permission_codes: string[] }
        Returns: boolean
      }
      has_department_membership: {
        Args: { p_department_id: string }
        Returns: boolean
      }
      has_facility_membership: {
        Args: { p_facility_id: string }
        Returns: boolean
      }
      has_permission: { Args: { p_permission_code: string }; Returns: boolean }
      has_permission_in_department: {
        Args: { p_department_id: string; p_permission_code: string }
        Returns: boolean
      }
      has_permission_in_facility: {
        Args: { p_facility_id: string; p_permission_code: string }
        Returns: boolean
      }
      has_permission_in_tenant: {
        Args: { p_permission_code: string; p_tenant_id: string }
        Returns: boolean
      }
      has_tenant_membership: { Args: { p_tenant_id: string }; Returns: boolean }
      heartbeat_background_worker: {
        Args: {
          p_available_slots?: number
          p_claimed_count?: number
          p_cpu_summary?: string
          p_event_loop_lag_ms?: number
          p_last_error_code?: string
          p_last_error_summary?: string
          p_memory_summary?: string
          p_running_count?: number
          p_worker_id: string
        }
        Returns: Json
      }
      idp_recalc_progress: {
        Args: { p_assignment_id: string }
        Returns: undefined
      }
      idp_report_by_department: {
        Args: { p_tenant_id: string }
        Returns: {
          avg_progress_pct: number
          cancelled_or_rejected: number
          completed: number
          compliance_pct: number
          department_code: string
          department_id: string
          department_name: string
          facility_id: string
          facility_name: string
          in_progress: number
          overdue: number
          pending_approval: number
          total_assignments: number
        }[]
      }
      idp_report_by_specialty: {
        Args: { p_tenant_id: string }
        Returns: {
          avg_progress_pct: number
          cancelled_or_rejected: number
          completed: number
          compliance_pct: number
          in_progress: number
          overdue: number
          pending_approval: number
          specialty: string
          total_assignments: number
        }[]
      }
      integration_outbox_retry: {
        Args: { p_event_id: string }
        Returns: {
          actor_auth_user_id: string | null
          actor_user_id: string | null
          aggregate_id: string
          aggregate_type: string
          aggregate_version: number
          attempts: number
          available_at: string
          causation_id: string | null
          claimed_at: string | null
          claimed_by: string | null
          classification: Database["public"]["Enums"]["integration_event_classification"]
          correlation_id: string | null
          dead_lettered_at: string | null
          department_id: string | null
          event_category: Database["public"]["Enums"]["integration_event_category"]
          event_hash: string
          event_type: string
          event_version: number
          facility_id: string | null
          failed_at: string | null
          id: string
          last_error_code: string | null
          last_error_message: string | null
          lease_expires_at: string | null
          max_attempts: number
          metadata: Json
          next_retry_at: string | null
          occurred_at: string
          outbox_model_version: number
          payload: Json
          payload_hash: string
          priority: Database["public"]["Enums"]["integration_event_priority"]
          recorded_at: string
          request_id: string | null
          row_version: number
          status: Database["public"]["Enums"]["integration_event_status"]
          succeeded_at: string | null
          tenant_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "integration_outbox_events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_within_notification_quiet_hours: {
        Args: {
          p_at?: string
          p_enabled: boolean
          p_end: string
          p_start: string
          p_timezone: string
        }
        Returns: boolean
      }
      mark_all_notifications_read: {
        Args: { p_before?: string; p_tenant_id?: string }
        Returns: number
      }
      mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      mark_notification_unread: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      materialize_due_background_schedules: {
        Args: { p_batch?: number }
        Returns: number
      }
      membership_is_valid: {
        Args: {
          p_status: Database["public"]["Enums"]["membership_status"]
          p_valid_from: string
          p_valid_to: string
        }
        Returns: boolean
      }
      notification_deliveries_claim: {
        Args: {
          p_batch_size: number
          p_channel: Database["public"]["Enums"]["notification_channel"]
          p_lease_seconds: number
          p_worker_id: string
        }
        Returns: {
          attempt_number: number
          channel: Database["public"]["Enums"]["notification_channel"]
          delivery_id: string
          lease_expires_at: string
          notification_id: string
          recipient_id: string
        }[]
      }
      notification_delivery_complete_attempt: {
        Args: {
          p_attempt_number: number
          p_attempt_status: Database["public"]["Enums"]["notification_attempt_status"]
          p_delivery_id: string
          p_duration_ms: number
          p_error_code: string
          p_error_summary: string
          p_next_retry_at: string
          p_next_status: Database["public"]["Enums"]["notification_delivery_status"]
          p_provider_key: string
          p_provider_message_id: string
          p_provider_response_code: string
          p_worker_id: string
        }
        Returns: undefined
      }
      notification_delivery_extend_lease: {
        Args: { p_delivery_id: string; p_seconds: number; p_worker_id: string }
        Returns: string
      }
      notification_delivery_start_attempt: {
        Args: {
          p_attempt_number: number
          p_delivery_id: string
          p_worker_id: string
        }
        Returns: undefined
      }
      notification_event_binding_activate: {
        Args: {
          p_binding_key: string
          p_event_key: string
          p_notification_key: string
        }
        Returns: Json
      }
      notification_event_binding_deactivate: {
        Args: {
          p_binding_key: string
          p_event_key: string
          p_notification_key: string
        }
        Returns: Json
      }
      notification_event_binding_summary: { Args: never; Returns: Json }
      notification_event_consumer_tick: {
        Args: {
          p_batch_size?: number
          p_lease_seconds?: number
          p_worker_id: string
        }
        Returns: Json
      }
      notification_model_version: { Args: never; Returns: number }
      notification_template_delete: {
        Args: { p_id: string }
        Returns: undefined
      }
      notification_template_upsert: {
        Args: {
          p_channel: Database["public"]["Enums"]["notification_channel"]
          p_default_locale: string
          p_id: string
          p_is_active: boolean
          p_notification_type_id: string
          p_template_key: string
          p_tenant_id: string
        }
        Returns: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          default_locale: string
          id: string
          is_active: boolean
          notification_type_id: string
          row_version: number
          template_key: string
          tenant_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_templates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      notification_template_version_create: {
        Args: {
          p_action_label: string
          p_action_url: string
          p_body: string
          p_content_classification: Database["public"]["Enums"]["notification_classification"]
          p_locale: string
          p_publish: boolean
          p_short_body: string
          p_subject: string
          p_template_id: string
          p_title: string
          p_variable_schema: Json
        }
        Returns: {
          action_label_template: string | null
          action_url_template: string | null
          body_template: string
          content_classification: Database["public"]["Enums"]["notification_classification"]
          created_at: string
          created_by_user_id: string | null
          id: string
          is_published: boolean
          locale: string
          notification_template_id: string
          published_at: string | null
          retired_at: string | null
          short_body_template: string | null
          subject_template: string | null
          template_hash: string
          tenant_id: string | null
          title_template: string
          variable_schema_json: Json
          version_number: number
        }
        SetofOptions: {
          from: "*"
          to: "notification_template_versions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      notification_tenant_policy_upsert: {
        Args: {
          p_allow_email: boolean
          p_allow_push: boolean
          p_allow_sms: boolean
          p_critical_bypass: boolean
          p_default_email: boolean
          p_default_in_app: boolean
          p_default_locale: string
          p_default_push: boolean
          p_default_sms: boolean
          p_default_timezone: string
          p_digest_enabled: boolean
          p_max_external_per_user_per_hour: number
          p_max_per_user_per_hour: number
          p_quiet_hours_enabled: boolean
          p_quiet_hours_end: string
          p_quiet_hours_start: string
          p_tenant_id: string
          p_urgent_bypass: boolean
        }
        Returns: {
          allow_email: boolean
          allow_push: boolean
          allow_sms: boolean
          created_at: string
          critical_bypass_quiet_hours: boolean
          default_digest_mode: Database["public"]["Enums"]["notification_digest_mode"]
          default_email_enabled: boolean
          default_in_app_enabled: boolean
          default_locale: string
          default_push_enabled: boolean
          default_sms_enabled: boolean
          default_timezone_name: string
          digest_enabled: boolean
          id: string
          mandatory_in_app_for_security: boolean
          mandatory_in_app_for_system: boolean
          max_external_deliveries_per_user_per_hour: number
          max_notifications_per_user_per_hour: number
          quiet_hours_default_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          row_version: number
          tenant_id: string
          updated_at: string
          urgent_bypass_quiet_hours: boolean
        }
        SetofOptions: {
          from: "*"
          to: "notification_tenant_policies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      notification_type_delete: { Args: { p_id: string }; Returns: undefined }
      notification_type_upsert: {
        Args: {
          p_allows_user_opt_out: boolean
          p_category: string
          p_default_channels: Database["public"]["Enums"]["notification_channel"][]
          p_default_priority: Database["public"]["Enums"]["notification_priority"]
          p_default_severity: Database["public"]["Enums"]["notification_severity"]
          p_description: string
          p_id: string
          p_is_active: boolean
          p_notification_key: string
          p_notification_name: string
          p_supports_digest: boolean
        }
        Returns: {
          allows_user_opt_out: boolean
          category: Database["public"]["Enums"]["notification_category"]
          contains_sensitive_data: boolean
          created_at: string
          deduplication_window_seconds: number | null
          default_channels: Database["public"]["Enums"]["notification_channel"][]
          default_expiration_seconds: number | null
          default_priority: Database["public"]["Enums"]["notification_priority"]
          default_severity: Database["public"]["Enums"]["notification_severity"]
          description: string | null
          id: string
          is_active: boolean
          is_internal: boolean
          is_mandatory: boolean
          mandatory_channels: Database["public"]["Enums"]["notification_channel"][]
          notification_key: string | null
          notification_name: string
          notification_version: number
          payload_classification: Database["public"]["Enums"]["notification_classification"]
          payload_schema_hash: string | null
          payload_schema_json: Json
          row_version: number
          supports_digest: boolean
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "notification_types"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      notifications_expire_due: {
        Args: { p_batch_size?: number }
        Returns: {
          deliveries_expired: number
          notifications_expired: number
        }[]
      }
      outbox_model_version: { Args: never; Returns: number }
      pause_background_schedule: {
        Args: { p_schedule_id: string }
        Returns: undefined
      }
      publish_notification_template_version: {
        Args: { p_template_version_id: string }
        Returns: undefined
      }
      recover_stale_background_jobs: {
        Args: { p_batch?: number }
        Returns: number
      }
      redact_background_job_json: { Args: { p: Json }; Returns: Json }
      redact_integration_payload: { Args: { p_input: Json }; Returns: Json }
      redact_notification_json: { Args: { p: Json }; Returns: Json }
      redact_sensitive_json: { Args: { p_input: Json }; Returns: Json }
      referral_transition_status: {
        Args: {
          p_entity_id: string
          p_entity_type: string
          p_new_status: string
          p_note?: string
        }
        Returns: undefined
      }
      register_background_worker: {
        Args: {
          p_application_version?: string
          p_deployment_id?: string
          p_environment_name?: string
          p_host_fingerprint?: string
          p_max_concurrency?: number
          p_metadata?: Json
          p_runtime_name?: string
          p_runtime_version?: string
          p_supported_job_keys: string[]
          p_supported_queues: string[]
          p_worker_instance_id: string
          p_worker_name: string
        }
        Returns: string
      }
      release_expired_integration_leases: { Args: never; Returns: number }
      render_notification_template: {
        Args: { p_template: string; p_variable_schema: Json; p_variables: Json }
        Returns: string
      }
      renew_background_job_lease: {
        Args: {
          p_extend_seconds?: number
          p_job_id: string
          p_lease_version: number
          p_worker_id: string
        }
        Returns: string
      }
      replay_background_job: {
        Args: { p_job_id: string; p_reason?: string }
        Returns: string
      }
      replay_integration_event: {
        Args: { p_event_id: string; p_reason?: string }
        Returns: undefined
      }
      request_background_job_cancellation: {
        Args: { p_job_id: string; p_reason?: string }
        Returns: undefined
      }
      reset_notification_preference: {
        Args: { p_preference_id: string }
        Returns: undefined
      }
      resume_background_schedule: {
        Args: { p_schedule_id: string }
        Returns: undefined
      }
      resume_user_role_assignment: {
        Args: { p_assignment_id: string; p_expected_version: number }
        Returns: undefined
      }
      retire_notification_template_version: {
        Args: { p_reason: string; p_template_version_id: string }
        Returns: undefined
      }
      revoke_user_role_assignment: {
        Args: { p_assignment_id: string; p_expected_version: number }
        Returns: undefined
      }
      role_create: {
        Args: {
          p_code: string
          p_description: string
          p_name: string
          p_role_type: Database["public"]["Enums"]["role_type"]
          p_scope_type: Database["public"]["Enums"]["permission_scope"]
          p_tenant_id: string
        }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          role_type: Database["public"]["Enums"]["role_type"]
          row_version: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status: Database["public"]["Enums"]["role_status"]
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "roles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      role_delete: { Args: { p_id: string }; Returns: undefined }
      role_set_permissions: {
        Args: { p_permission_ids: string[]; p_role_id: string }
        Returns: number
      }
      role_update: {
        Args: {
          p_description: string
          p_id: string
          p_name: string
          p_status: Database["public"]["Enums"]["role_status"]
        }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          role_type: Database["public"]["Enums"]["role_type"]
          row_version: number
          scope_type: Database["public"]["Enums"]["permission_scope"]
          status: Database["public"]["Enums"]["role_status"]
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "roles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      run_idp_reminders: { Args: never; Returns: Json }
      start_background_job: {
        Args: { p_job_id: string; p_lease_version: number; p_worker_id: string }
        Returns: undefined
      }
      stop_background_worker: {
        Args: { p_worker_id: string }
        Returns: undefined
      }
      student_portal_me: {
        Args: never
        Returns: {
          code: string
          date_of_birth: string
          email: string
          facility_id: string
          full_name: string
          id: string
          job_title: string
          phone: string
          status: string
          tenant_id: string
        }[]
      }
      student_portal_my_certificates: {
        Args: never
        Returns: {
          class_code: string
          class_name: string
          code: string
          expire_at: string
          id: string
          issued_at: string
          status: string
          verification_hash: string
        }[]
      }
      student_portal_my_classes: {
        Args: never
        Returns: {
          absent_sessions: number
          attendance_rate: number
          attended_sessions: number
          class_code: string
          class_id: string
          class_name: string
          class_status: string
          end_date: string
          enrolled_at: string
          enrollment_id: string
          enrollment_status: string
          grade: string
          location: string
          mode: string
          passed: boolean
          recorded_sessions: number
          score: number
          start_date: string
          total_hours: number
          total_sessions: number
        }[]
      }
      student_portal_my_idp: {
        Args: never
        Returns: {
          assignment_id: string
          assignment_status: string
          due_date: string
          item_completed_at: string
          item_due_date: string
          item_id: string
          item_label: string
          item_required: boolean
          item_status: string
          progress_pct: number
          start_date: string
          template_name: string
        }[]
      }
      student_portal_my_sessions: {
        Args: never
        Returns: {
          class_id: string
          class_name: string
          end_at: string
          location: string
          meeting_url: string
          session_id: string
          session_no: number
          start_at: string
          status: string
          title: string
        }[]
      }
      student_portal_my_student_ids: { Args: never; Returns: string[] }
      suspend_user_role_assignment: {
        Args: { p_assignment_id: string; p_expected_version: number }
        Returns: undefined
      }
      training_approve_application: {
        Args: { _application_id: string; _review_note?: string }
        Returns: {
          enrollment_id: string
          student_id: string
        }[]
      }
      training_auto_enroll_application: {
        Args: { _application_id: string; _note?: string }
        Returns: undefined
      }
      training_confirm_payment: {
        Args: { _application_id: string; _external_id?: string }
        Returns: undefined
      }
      training_declare_payment: {
        Args: { _citizen_id: string; _code: string; _payer_note: string }
        Returns: {
          payment_status: string
          reference_code: string
        }[]
      }
      training_handover_application: {
        Args: { _application_id: string }
        Returns: undefined
      }
      training_issue_certificate: {
        Args: { p_enrollment_id: string; p_expire_at?: string }
        Returns: string
      }
      training_payment_mark_paid: {
        Args: {
          _amount?: number
          _external_id?: string
          _provider?: string
          _reference_code: string
        }
        Returns: {
          application_code: string
          status: string
        }[]
      }
      training_public_attach_document: {
        Args: {
          _code: string
          _document_key?: string
          _name: string
          _path: string
          _phone: string
          _size: number
        }
        Returns: undefined
      }
      training_public_open_classes: {
        Args: never
        Returns: {
          code: string
          description: string
          end_date: string
          id: string
          location: string
          min_quota: number
          mode: string
          name: string
          quota: number
          registered: number
          registration_deadline: string
          required_documents: string[]
          schedule_note: string
          specialty_code: string
          start_date: string
          status: string
          tenant_name: string
          total_hours: number
          tuition_fee: number
        }[]
      }
      training_public_registration_config: {
        Args: { _class_id: string }
        Returns: Json
      }
      training_reject_application: {
        Args: { _application_id: string; _review_note: string }
        Returns: undefined
      }
      training_search_certificates: {
        Args: { _q: string }
        Returns: {
          class_code: string
          class_name: string
          code: string
          expire_at: string
          issued_at: string
          revoked_at: string
          status: string
          student_code: string
          student_name: string
          tenant_name: string
          verification_hash: string
        }[]
      }
      training_set_missing_documents: {
        Args: { _application_id: string; _documents: string[] }
        Returns: undefined
      }
      training_submit_application:
        | {
            Args: {
              _address?: string
              _applicant_type: string
              _attachments?: Json
              _citizen_id: string
              _class_id: string
              _date_of_birth: string
              _email: string
              _full_name: string
              _gender: string
              _internal_note?: string
              _job_title: string
              _note: string
              _organization: string
              _phone: string
            }
            Returns: {
              application_code: string
              fee_amount: number
              payment_reference: string
              provider: string
              status: string
            }[]
          }
        | {
            Args: {
              _address?: string
              _applicant_type: string
              _attachments?: Json
              _citizen_id: string
              _citizen_issued_at?: string
              _citizen_issued_on?: string
              _class_id: string
              _date_of_birth: string
              _email: string
              _full_name: string
              _gender: string
              _internal_note?: string
              _job_title: string
              _note: string
              _organization: string
              _phone: string
            }
            Returns: {
              application_code: string
              fee_amount: number
              payment_reference: string
              provider: string
              status: string
            }[]
          }
      training_track_application: {
        Args: { _citizen_id: string; _code: string }
        Returns: {
          class_code: string
          class_name: string
          code: string
          contract_required: boolean
          contract_signed: boolean
          created_at: string
          fee_amount: number
          full_name: string
          paid_at: string
          payment_reference: string
          payment_status: string
          review_note: string
          status: string
          tenant_name: string
        }[]
      }
      training_update_application_review: {
        Args: {
          _application_id: string
          _contract_note?: string
          _contract_required?: boolean
          _fee_amount?: number
          _review_note?: string
        }
        Returns: undefined
      }
      training_verify_certificate: {
        Args: { _code: string }
        Returns: {
          class_code: string
          class_name: string
          code: string
          expire_at: string
          issued_at: string
          revoked_at: string
          status: string
          student_code: string
          student_name: string
          tenant_name: string
          verification_hash: string
        }[]
      }
      unarchive_notification: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      update_notification_tenant_policy: {
        Args: { p_expected_version: number; p_patch: Json; p_tenant_id: string }
        Returns: number
      }
      upsert_notification_preference: {
        Args: {
          p_digest_mode?: Database["public"]["Enums"]["notification_digest_mode"]
          p_email_enabled: boolean
          p_in_app_enabled: boolean
          p_notification_category: Database["public"]["Enums"]["notification_category"]
          p_notification_key: string
          p_push_enabled: boolean
          p_quiet_hours_enabled?: boolean
          p_quiet_hours_end?: string
          p_quiet_hours_start?: string
          p_sms_enabled: boolean
          p_tenant_id: string
          p_timezone_name?: string
        }
        Returns: string
      }
      validate_background_cron_expression: {
        Args: { p_expr: string }
        Returns: boolean
      }
      validate_notification_action_url: {
        Args: { p_url: string }
        Returns: boolean
      }
      verify_audit_chain: { Args: { p_tenant_id?: string }; Returns: Json }
      vn_normalize_text: { Args: { _t: string }; Returns: string }
    }
    Enums: {
      assignment_status: "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED"
      audit_actor_type:
        | "USER"
        | "SYSTEM"
        | "SERVICE"
        | "JOB"
        | "ANONYMOUS"
        | "UNKNOWN"
      audit_event_category:
        | "AUTH"
        | "AUTHORIZATION"
        | "RBAC"
        | "ORGANIZATION"
        | "CONFIGURATION"
        | "SYSTEM"
        | "SECURITY"
        | "DATA"
        | "API"
        | "INTEGRATION"
      audit_export_status:
        | "REQUESTED"
        | "APPROVED"
        | "REJECTED"
        | "COMPLETED"
        | "FAILED"
        | "CANCELLED"
      audit_outcome: "SUCCESS" | "FAILURE" | "DENIED" | "ERROR" | "PARTIAL"
      audit_retention_status: "ACTIVE" | "ARCHIVED" | "LEGAL_HOLD" | "EXPIRED"
      audit_severity: "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
      background_attempt_status:
        | "CLAIMED"
        | "RUNNING"
        | "SUCCEEDED"
        | "FAILED_RETRYABLE"
        | "FAILED_PERMANENT"
        | "CANCELLED"
        | "TIMED_OUT"
        | "ABANDONED"
      background_job_category:
        | "PLATFORM"
        | "INTEGRATION"
        | "AUDIT"
        | "SECURITY"
        | "NOTIFICATION"
        | "DOCUMENT"
        | "REPORTING"
        | "TRAINING"
        | "REFERRAL"
        | "CERTIFICATE"
        | "AI"
        | "SEARCH"
        | "MAINTENANCE"
        | "SYNCHRONIZATION"
      background_job_classification:
        | "PUBLIC"
        | "INTERNAL"
        | "CONFIDENTIAL"
        | "RESTRICTED"
      background_job_priority: "LOW" | "NORMAL" | "HIGH" | "CRITICAL"
      background_job_source_type:
        | "APPLICATION"
        | "INTEGRATION_EVENT"
        | "SCHEDULE"
        | "OPERATOR"
        | "PARENT_JOB"
        | "SYSTEM"
      background_job_status:
        | "PENDING"
        | "SCHEDULED"
        | "BLOCKED"
        | "CLAIMED"
        | "RUNNING"
        | "RETRY"
        | "SUCCEEDED"
        | "FAILED"
        | "CANCEL_REQUESTED"
        | "CANCELLED"
        | "DEAD_LETTER"
        | "EXPIRED"
      background_schedule_firing_status: "CREATED" | "SKIPPED" | "FAILED"
      background_schedule_misfire_policy:
        | "SKIP"
        | "RUN_ONCE"
        | "CATCH_UP_BOUNDED"
      background_schedule_overlap_policy:
        | "ALLOW"
        | "SKIP_IF_RUNNING"
        | "QUEUE_AFTER_CURRENT"
        | "REPLACE_PENDING"
      background_schedule_type: "CRON" | "INTERVAL" | "ONE_TIME"
      background_worker_status:
        | "STARTING"
        | "ACTIVE"
        | "DRAINING"
        | "OFFLINE"
        | "STOPPED"
        | "UNHEALTHY"
      department_status: "ACTIVE" | "INACTIVE"
      department_type:
        | "CLINICAL"
        | "PARACLINICAL"
        | "ADMINISTRATIVE"
        | "TRAINING"
        | "REFERRAL_SUPPORT"
        | "OTHER"
      document_share_subject_type: "ROLE" | "USER" | "FACILITY" | "DEPARTMENT"
      facility_status: "ACTIVE" | "INACTIVE"
      facility_type:
        | "HOSPITAL"
        | "CLINIC"
        | "TRAINING_CENTER"
        | "ADMINISTRATIVE_UNIT"
        | "OTHER"
      idp_assignment_status:
        | "PENDING_APPROVAL"
        | "IN_PROGRESS"
        | "COMPLETED"
        | "OVERDUE"
        | "CANCELLED"
        | "REJECTED"
      idp_item_ref_kind: "COURSE" | "CERTIFICATE" | "REFERENCE"
      idp_item_status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE"
      idp_status: "ACTIVE" | "INACTIVE"
      integration_delivery_status:
        | "STARTED"
        | "SUCCEEDED"
        | "FAILED"
        | "TIMEOUT"
        | "SKIPPED"
      integration_event_category:
        | "AUTH"
        | "RBAC"
        | "ORGANIZATION"
        | "TRAINING"
        | "REFERRAL"
        | "DOCUMENT"
        | "NOTIFICATION"
        | "INTEGRATION"
        | "SYSTEM"
        | "SECURITY"
      integration_event_classification:
        | "PUBLIC"
        | "INTERNAL"
        | "CONFIDENTIAL"
        | "RESTRICTED"
      integration_event_priority: "LOW" | "NORMAL" | "HIGH" | "CRITICAL"
      integration_event_status:
        | "PENDING"
        | "CLAIMED"
        | "SUCCEEDED"
        | "FAILED"
        | "DEAD_LETTERED"
        | "SKIPPED"
      integration_inbox_status:
        | "RECEIVED"
        | "PROCESSING"
        | "PROCESSED"
        | "FAILED"
        | "SKIPPED"
      membership_status: "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED"
      membership_type:
        | "STAFF"
        | "MANAGER"
        | "TRAINEE"
        | "LECTURER"
        | "REFERRAL_LEAD"
        | "OBSERVER"
        | "OTHER"
      notification_attempt_status:
        | "STARTED"
        | "ACCEPTED"
        | "DELIVERED"
        | "FAILED_RETRYABLE"
        | "FAILED_PERMANENT"
        | "SUPPRESSED"
        | "CANCELLED"
        | "TIMED_OUT"
        | "ABANDONED"
      notification_category:
        | "SECURITY"
        | "SYSTEM"
        | "ACCOUNT"
        | "TRAINING"
        | "REFERRAL"
        | "CERTIFICATE"
        | "DOCUMENT"
        | "WORKFLOW"
        | "INTEGRATION"
        | "REPORTING"
        | "MAINTENANCE"
        | "ANNOUNCEMENT"
      notification_channel:
        | "IN_APP"
        | "EMAIL"
        | "SMS"
        | "PUSH"
        | "WEBHOOK"
        | "VOICE"
      notification_classification:
        | "PUBLIC"
        | "INTERNAL"
        | "SENSITIVE"
        | "RESTRICTED"
      notification_delivery_status:
        | "PENDING"
        | "SCHEDULED"
        | "CLAIMED"
        | "SENDING"
        | "SENT"
        | "DELIVERED"
        | "RETRY"
        | "FAILED"
        | "SUPPRESSED"
        | "CANCELLED"
        | "EXPIRED"
      notification_digest_mode:
        | "IMMEDIATE"
        | "HOURLY"
        | "DAILY"
        | "WEEKLY"
        | "OFF"
      notification_priority: "LOW" | "NORMAL" | "HIGH" | "URGENT"
      notification_recipient_type:
        | "USER"
        | "ROLE"
        | "GROUP"
        | "TENANT_ADMINS"
        | "FACILITY_ADMINS"
        | "DEPARTMENT_ADMINS"
      notification_severity:
        | "INFO"
        | "SUCCESS"
        | "WARNING"
        | "HIGH"
        | "CRITICAL"
      notification_source_type:
        | "APP_COMMAND"
        | "INTEGRATION_EVENT"
        | "BACKGROUND_JOB"
        | "SCHEDULE"
        | "OPERATOR"
        | "SECURITY_EVENT"
        | "SYSTEM"
      notification_status:
        | "ACTIVE"
        | "PARTIALLY_DELIVERED"
        | "DELIVERED"
        | "SUPPRESSED"
        | "CANCELLED"
        | "EXPIRED"
      notification_suppression_type:
        | "USER_PREFERENCE"
        | "TENANT_POLICY"
        | "MANDATORY_CHANNEL_NOT_CONFIGURED"
        | "QUIET_HOURS_DEFERRED"
        | "DUPLICATE"
        | "RATE_LIMIT"
        | "RECIPIENT_INACTIVE"
        | "RECIPIENT_UNRESOLVED"
        | "CHANNEL_UNAVAILABLE"
        | "CLASSIFICATION_RESTRICTED"
        | "EXPIRED"
        | "OPERATOR_CANCELLED"
        | "SECURITY_POLICY"
      permission_risk: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
      permission_scope: "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT"
      permission_status: "ACTIVE" | "INACTIVE"
      referral_activity_status:
        | "PLANNED"
        | "IN_PROGRESS"
        | "COMPLETED"
        | "CANCELLED"
      referral_activity_type:
        | "SUPERVISION"
        | "TRAINING"
        | "CONSULTATION"
        | "TRANSFER"
        | "MEETING"
        | "OTHER"
      referral_plan_status:
        | "DRAFT"
        | "UPCOMING"
        | "ONGOING"
        | "COMPLETED"
        | "CANCELLED"
      referral_recommendation_priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
      referral_recommendation_status:
        | "PENDING"
        | "PROCESSING"
        | "RESOLVED"
        | "OVERDUE"
        | "REJECTED"
      referral_unit_level:
        | "PROVINCIAL"
        | "DISTRICT"
        | "COMMUNE"
        | "HOSPITAL"
        | "OTHER"
      referral_unit_status: "ACTIVE" | "INACTIVE"
      role_status: "ACTIVE" | "INACTIVE"
      role_type: "SYSTEM" | "TENANT" | "FACILITY" | "DEPARTMENT"
      tenant_status: "ACTIVE" | "SUSPENDED" | "INACTIVE"
      training_applicant_type:
        | "STAFF_FEE"
        | "FINAL_YEAR_STUDENT"
        | "INTERN"
        | "OTHER"
      training_application_status:
        | "SUBMITTED"
        | "PENDING_PAYMENT"
        | "PAID"
        | "APPROVED"
        | "REJECTED"
        | "CANCELLED"
      training_attendance_status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"
      training_certificate_status: "ISSUED" | "REVOKED" | "EXPIRED"
      training_class_lecturer_role: "LEAD" | "ASSISTANT" | "GUEST"
      training_class_mode: "IN_PERSON" | "ONLINE" | "HYBRID"
      training_class_status:
        | "DRAFT"
        | "OPEN"
        | "IN_PROGRESS"
        | "COMPLETED"
        | "CANCELLED"
        | "CLOSED"
      training_enrollment_status:
        | "ENROLLED"
        | "WITHDRAWN"
        | "COMPLETED"
        | "FAILED"
      training_gender: "MALE" | "FEMALE" | "OTHER" | "UNSPECIFIED"
      training_payment_provider: "VIETQR" | "STRIPE"
      training_payment_status:
        | "PENDING"
        | "PAID"
        | "FAILED"
        | "REFUNDED"
        | "CANCELLED"
      training_person_status: "ACTIVE" | "INACTIVE"
      training_result_grade: "EXCELLENT" | "GOOD" | "AVERAGE" | "PASS" | "FAIL"
      training_session_status: "DRAFT" | "SCHEDULED" | "COMPLETED" | "CANCELLED"
      user_profile_status: "ACTIVE" | "SUSPENDED" | "INACTIVE"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      assignment_status: ["ACTIVE", "SUSPENDED", "EXPIRED", "REVOKED"],
      audit_actor_type: [
        "USER",
        "SYSTEM",
        "SERVICE",
        "JOB",
        "ANONYMOUS",
        "UNKNOWN",
      ],
      audit_event_category: [
        "AUTH",
        "AUTHORIZATION",
        "RBAC",
        "ORGANIZATION",
        "CONFIGURATION",
        "SYSTEM",
        "SECURITY",
        "DATA",
        "API",
        "INTEGRATION",
      ],
      audit_export_status: [
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "COMPLETED",
        "FAILED",
        "CANCELLED",
      ],
      audit_outcome: ["SUCCESS", "FAILURE", "DENIED", "ERROR", "PARTIAL"],
      audit_retention_status: ["ACTIVE", "ARCHIVED", "LEGAL_HOLD", "EXPIRED"],
      audit_severity: ["INFO", "LOW", "MEDIUM", "HIGH", "CRITICAL"],
      background_attempt_status: [
        "CLAIMED",
        "RUNNING",
        "SUCCEEDED",
        "FAILED_RETRYABLE",
        "FAILED_PERMANENT",
        "CANCELLED",
        "TIMED_OUT",
        "ABANDONED",
      ],
      background_job_category: [
        "PLATFORM",
        "INTEGRATION",
        "AUDIT",
        "SECURITY",
        "NOTIFICATION",
        "DOCUMENT",
        "REPORTING",
        "TRAINING",
        "REFERRAL",
        "CERTIFICATE",
        "AI",
        "SEARCH",
        "MAINTENANCE",
        "SYNCHRONIZATION",
      ],
      background_job_classification: [
        "PUBLIC",
        "INTERNAL",
        "CONFIDENTIAL",
        "RESTRICTED",
      ],
      background_job_priority: ["LOW", "NORMAL", "HIGH", "CRITICAL"],
      background_job_source_type: [
        "APPLICATION",
        "INTEGRATION_EVENT",
        "SCHEDULE",
        "OPERATOR",
        "PARENT_JOB",
        "SYSTEM",
      ],
      background_job_status: [
        "PENDING",
        "SCHEDULED",
        "BLOCKED",
        "CLAIMED",
        "RUNNING",
        "RETRY",
        "SUCCEEDED",
        "FAILED",
        "CANCEL_REQUESTED",
        "CANCELLED",
        "DEAD_LETTER",
        "EXPIRED",
      ],
      background_schedule_firing_status: ["CREATED", "SKIPPED", "FAILED"],
      background_schedule_misfire_policy: [
        "SKIP",
        "RUN_ONCE",
        "CATCH_UP_BOUNDED",
      ],
      background_schedule_overlap_policy: [
        "ALLOW",
        "SKIP_IF_RUNNING",
        "QUEUE_AFTER_CURRENT",
        "REPLACE_PENDING",
      ],
      background_schedule_type: ["CRON", "INTERVAL", "ONE_TIME"],
      background_worker_status: [
        "STARTING",
        "ACTIVE",
        "DRAINING",
        "OFFLINE",
        "STOPPED",
        "UNHEALTHY",
      ],
      department_status: ["ACTIVE", "INACTIVE"],
      department_type: [
        "CLINICAL",
        "PARACLINICAL",
        "ADMINISTRATIVE",
        "TRAINING",
        "REFERRAL_SUPPORT",
        "OTHER",
      ],
      document_share_subject_type: ["ROLE", "USER", "FACILITY", "DEPARTMENT"],
      facility_status: ["ACTIVE", "INACTIVE"],
      facility_type: [
        "HOSPITAL",
        "CLINIC",
        "TRAINING_CENTER",
        "ADMINISTRATIVE_UNIT",
        "OTHER",
      ],
      idp_assignment_status: [
        "PENDING_APPROVAL",
        "IN_PROGRESS",
        "COMPLETED",
        "OVERDUE",
        "CANCELLED",
        "REJECTED",
      ],
      idp_item_ref_kind: ["COURSE", "CERTIFICATE", "REFERENCE"],
      idp_item_status: ["PENDING", "IN_PROGRESS", "COMPLETED", "OVERDUE"],
      idp_status: ["ACTIVE", "INACTIVE"],
      integration_delivery_status: [
        "STARTED",
        "SUCCEEDED",
        "FAILED",
        "TIMEOUT",
        "SKIPPED",
      ],
      integration_event_category: [
        "AUTH",
        "RBAC",
        "ORGANIZATION",
        "TRAINING",
        "REFERRAL",
        "DOCUMENT",
        "NOTIFICATION",
        "INTEGRATION",
        "SYSTEM",
        "SECURITY",
      ],
      integration_event_classification: [
        "PUBLIC",
        "INTERNAL",
        "CONFIDENTIAL",
        "RESTRICTED",
      ],
      integration_event_priority: ["LOW", "NORMAL", "HIGH", "CRITICAL"],
      integration_event_status: [
        "PENDING",
        "CLAIMED",
        "SUCCEEDED",
        "FAILED",
        "DEAD_LETTERED",
        "SKIPPED",
      ],
      integration_inbox_status: [
        "RECEIVED",
        "PROCESSING",
        "PROCESSED",
        "FAILED",
        "SKIPPED",
      ],
      membership_status: ["ACTIVE", "SUSPENDED", "EXPIRED", "REVOKED"],
      membership_type: [
        "STAFF",
        "MANAGER",
        "TRAINEE",
        "LECTURER",
        "REFERRAL_LEAD",
        "OBSERVER",
        "OTHER",
      ],
      notification_attempt_status: [
        "STARTED",
        "ACCEPTED",
        "DELIVERED",
        "FAILED_RETRYABLE",
        "FAILED_PERMANENT",
        "SUPPRESSED",
        "CANCELLED",
        "TIMED_OUT",
        "ABANDONED",
      ],
      notification_category: [
        "SECURITY",
        "SYSTEM",
        "ACCOUNT",
        "TRAINING",
        "REFERRAL",
        "CERTIFICATE",
        "DOCUMENT",
        "WORKFLOW",
        "INTEGRATION",
        "REPORTING",
        "MAINTENANCE",
        "ANNOUNCEMENT",
      ],
      notification_channel: [
        "IN_APP",
        "EMAIL",
        "SMS",
        "PUSH",
        "WEBHOOK",
        "VOICE",
      ],
      notification_classification: [
        "PUBLIC",
        "INTERNAL",
        "SENSITIVE",
        "RESTRICTED",
      ],
      notification_delivery_status: [
        "PENDING",
        "SCHEDULED",
        "CLAIMED",
        "SENDING",
        "SENT",
        "DELIVERED",
        "RETRY",
        "FAILED",
        "SUPPRESSED",
        "CANCELLED",
        "EXPIRED",
      ],
      notification_digest_mode: [
        "IMMEDIATE",
        "HOURLY",
        "DAILY",
        "WEEKLY",
        "OFF",
      ],
      notification_priority: ["LOW", "NORMAL", "HIGH", "URGENT"],
      notification_recipient_type: [
        "USER",
        "ROLE",
        "GROUP",
        "TENANT_ADMINS",
        "FACILITY_ADMINS",
        "DEPARTMENT_ADMINS",
      ],
      notification_severity: ["INFO", "SUCCESS", "WARNING", "HIGH", "CRITICAL"],
      notification_source_type: [
        "APP_COMMAND",
        "INTEGRATION_EVENT",
        "BACKGROUND_JOB",
        "SCHEDULE",
        "OPERATOR",
        "SECURITY_EVENT",
        "SYSTEM",
      ],
      notification_status: [
        "ACTIVE",
        "PARTIALLY_DELIVERED",
        "DELIVERED",
        "SUPPRESSED",
        "CANCELLED",
        "EXPIRED",
      ],
      notification_suppression_type: [
        "USER_PREFERENCE",
        "TENANT_POLICY",
        "MANDATORY_CHANNEL_NOT_CONFIGURED",
        "QUIET_HOURS_DEFERRED",
        "DUPLICATE",
        "RATE_LIMIT",
        "RECIPIENT_INACTIVE",
        "RECIPIENT_UNRESOLVED",
        "CHANNEL_UNAVAILABLE",
        "CLASSIFICATION_RESTRICTED",
        "EXPIRED",
        "OPERATOR_CANCELLED",
        "SECURITY_POLICY",
      ],
      permission_risk: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      permission_scope: ["GLOBAL", "TENANT", "FACILITY", "DEPARTMENT"],
      permission_status: ["ACTIVE", "INACTIVE"],
      referral_activity_status: [
        "PLANNED",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED",
      ],
      referral_activity_type: [
        "SUPERVISION",
        "TRAINING",
        "CONSULTATION",
        "TRANSFER",
        "MEETING",
        "OTHER",
      ],
      referral_plan_status: [
        "DRAFT",
        "UPCOMING",
        "ONGOING",
        "COMPLETED",
        "CANCELLED",
      ],
      referral_recommendation_priority: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      referral_recommendation_status: [
        "PENDING",
        "PROCESSING",
        "RESOLVED",
        "OVERDUE",
        "REJECTED",
      ],
      referral_unit_level: [
        "PROVINCIAL",
        "DISTRICT",
        "COMMUNE",
        "HOSPITAL",
        "OTHER",
      ],
      referral_unit_status: ["ACTIVE", "INACTIVE"],
      role_status: ["ACTIVE", "INACTIVE"],
      role_type: ["SYSTEM", "TENANT", "FACILITY", "DEPARTMENT"],
      tenant_status: ["ACTIVE", "SUSPENDED", "INACTIVE"],
      training_applicant_type: [
        "STAFF_FEE",
        "FINAL_YEAR_STUDENT",
        "INTERN",
        "OTHER",
      ],
      training_application_status: [
        "SUBMITTED",
        "PENDING_PAYMENT",
        "PAID",
        "APPROVED",
        "REJECTED",
        "CANCELLED",
      ],
      training_attendance_status: ["PRESENT", "ABSENT", "LATE", "EXCUSED"],
      training_certificate_status: ["ISSUED", "REVOKED", "EXPIRED"],
      training_class_lecturer_role: ["LEAD", "ASSISTANT", "GUEST"],
      training_class_mode: ["IN_PERSON", "ONLINE", "HYBRID"],
      training_class_status: [
        "DRAFT",
        "OPEN",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED",
        "CLOSED",
      ],
      training_enrollment_status: [
        "ENROLLED",
        "WITHDRAWN",
        "COMPLETED",
        "FAILED",
      ],
      training_gender: ["MALE", "FEMALE", "OTHER", "UNSPECIFIED"],
      training_payment_provider: ["VIETQR", "STRIPE"],
      training_payment_status: [
        "PENDING",
        "PAID",
        "FAILED",
        "REFUNDED",
        "CANCELLED",
      ],
      training_person_status: ["ACTIVE", "INACTIVE"],
      training_result_grade: ["EXCELLENT", "GOOD", "AVERAGE", "PASS", "FAIL"],
      training_session_status: ["DRAFT", "SCHEDULED", "COMPLETED", "CANCELLED"],
      user_profile_status: ["ACTIVE", "SUSPENDED", "INACTIVE"],
    },
  },
} as const
