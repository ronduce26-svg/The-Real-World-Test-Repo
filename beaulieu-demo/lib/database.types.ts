
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "account_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity_id": string,"id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id": string,"id"?: string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string,"id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity_id": string | null,"entity_table": string,"id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string | null,"entity_table": string,"id"?: string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string | null,"entity_table"?: string,"id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_audit_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_notes": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_notes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"availability_exceptions": {
                  Row: {
                    "created_at": string,"date": string,"end_time": string | null,"id": string,"kind": Database["public"]['Enums']["exception_kind"],"max_slots": number | null,"reason": string | null,"session_id": string,"start_time": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date": string,"end_time"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["exception_kind"],"max_slots"?: number | null,"reason"?: string | null,"session_id": string,"start_time"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"date"?: string,"end_time"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["exception_kind"],"max_slots"?: number | null,"reason"?: string | null,"session_id"?: string,"start_time"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "availability_exceptions_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"availability_rules": {
                  Row: {
                    "created_at": string,"end_time": string,"id": string,"session_id": string,"slot_duration_min": number,"slot_interval_min": number,"start_time": string,"updated_at": string,"valid_from": string | null,"valid_until": string | null,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_time": string,"id"?: string,"session_id": string,"slot_duration_min": number,"slot_interval_min"?: number,"start_time": string,"updated_at"?: string,"valid_from"?: string | null,"valid_until"?: string | null,"weekday": number
                  }
                  Update: {
                    "created_at"?: string,"end_time"?: string,"id"?: string,"session_id"?: string,"slot_duration_min"?: number,"slot_interval_min"?: number,"start_time"?: string,"updated_at"?: string,"valid_from"?: string | null,"valid_until"?: string | null,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "availability_rules_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity_id": string,"id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id": string,"id"?: string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string,"id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_notes": {
                  Row: {
                    "author_id": string | null,"body": string,"booking_id": string,"created_at": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"booking_id": string,"created_at"?: string,"id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"booking_id"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_notes_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "answers": NonNullable<Json>,"attended_at": string | null,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"client_note": string | null,"confirmed_at": string | null,"created_at": string,"currency": string,"id": string,"occurrence_id": string,"price_cents_snapshot": number,"reference": string,"seats": number,"session_id": string,"source": Database["public"]['Enums']["booking_source"],"status": Database["public"]['Enums']["booking_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"attended_at"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"client_note"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"occurrence_id": string,"price_cents_snapshot"?: number,"reference"?: string,"seats"?: number,"session_id": string,"source"?: Database["public"]['Enums']["booking_source"],"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"attended_at"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"client_note"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"occurrence_id"?: string,"price_cents_snapshot"?: number,"reference"?: string,"seats"?: number,"session_id"?: string,"source"?: Database["public"]['Enums']["booking_source"],"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "session_occurrences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"email_log": {
                  Row: {
                    "created_at": string,"error": string | null,"id": string,"provider_id": string | null,"recipient": string,"status": Database["public"]['Enums']["email_status"],"template": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error"?: string | null,"id"?: string,"provider_id"?: string | null,"recipient": string,"status"?: Database["public"]['Enums']["email_status"],"template": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"error"?: string | null,"id"?: string,"provider_id"?: string | null,"recipient"?: string,"status"?: Database["public"]['Enums']["email_status"],"template"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_log_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"login_events": {
                  Row: {
                    "created_at": string,"email": string | null,"event": Database["public"]['Enums']["login_event_kind"],"id": string,"ip": unknown,"user_agent": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"event": Database["public"]['Enums']["login_event_kind"],"id"?: string,"ip"?: unknown,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"event"?: Database["public"]['Enums']["login_event_kind"],"id"?: string,"ip"?: unknown,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "login_events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"kind": string,"link": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"link"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "account_status": Database["public"]['Enums']["account_status"],"audience": (Database["public"]['Enums']["audience"])[],"avatar_path": string | null,"consent_at": string | null,"created_at": string,"deleted_at": string | null,"email": string,"first_name": string | null,"id": string,"last_login_at": string | null,"last_name": string | null,"marketing_consent": boolean,"phone": string | null,"role": Database["public"]['Enums']["app_role"],"status_reason": string | null,"status_until": string | null,"units_owned": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_status"?: Database["public"]['Enums']["account_status"],"audience"?: (Database["public"]['Enums']["audience"])[],"avatar_path"?: string | null,"consent_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email": string,"first_name"?: string | null,"id": string,"last_login_at"?: string | null,"last_name"?: string | null,"marketing_consent"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"status_reason"?: string | null,"status_until"?: string | null,"units_owned"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "account_status"?: Database["public"]['Enums']["account_status"],"audience"?: (Database["public"]['Enums']["audience"])[],"avatar_path"?: string | null,"consent_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string,"first_name"?: string | null,"id"?: string,"last_login_at"?: string | null,"last_name"?: string | null,"marketing_consent"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"status_reason"?: string | null,"status_until"?: string | null,"units_owned"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"properties": {
                  Row: {
                    "address_line": string,"city": string,"created_at": string,"id": string,"is_active": boolean,"name": string,"notes": string | null,"postal_code": string | null,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"city": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"notes"?: string | null,"postal_code"?: string | null,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string,"city"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"notes"?: string | null,"postal_code"?: string | null,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"session_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity_id": string,"id": string,"reason": string | null,"source_id": string,"source_table": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id": string,"id"?: string,"reason"?: string | null,"source_id": string,"source_table": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string,"id"?: string,"reason"?: string | null,"source_id"?: string,"source_table"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"session_occurrences": {
                  Row: {
                    "booked_count": number,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"created_at": string,"ends_at": string,"id": string,"max_slots": number,"session_id": string,"source": Database["public"]['Enums']["occurrence_source"],"starts_at": string,"status": Database["public"]['Enums']["occurrence_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booked_count"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"created_at"?: string,"ends_at": string,"id"?: string,"max_slots": number,"session_id": string,"source"?: Database["public"]['Enums']["occurrence_source"],"starts_at": string,"status"?: Database["public"]['Enums']["occurrence_status"],"updated_at"?: string
                  }
                  Update: {
                    "booked_count"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"created_at"?: string,"ends_at"?: string,"id"?: string,"max_slots"?: number,"session_id"?: string,"source"?: Database["public"]['Enums']["occurrence_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["occurrence_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_occurrences_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_occurrences_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_types": {
                  Row: {
                    "audience": Database["public"]['Enums']["audience"],"color": string | null,"created_at": string,"default_duration_min": number,"default_location_mode": Database["public"]['Enums']["location_mode"],"default_max_slots": number,"default_price_cents": number,"description": string | null,"id": string,"is_active": boolean,"name": string,"position": number,"requires_approval": boolean,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience": Database["public"]['Enums']["audience"],"color"?: string | null,"created_at"?: string,"default_duration_min"?: number,"default_location_mode"?: Database["public"]['Enums']["location_mode"],"default_max_slots"?: number,"default_price_cents"?: number,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"position"?: number,"requires_approval"?: boolean,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "audience"?: Database["public"]['Enums']["audience"],"color"?: string | null,"created_at"?: string,"default_duration_min"?: number,"default_location_mode"?: Database["public"]['Enums']["location_mode"],"default_max_slots"?: number,"default_price_cents"?: number,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"position"?: number,"requires_approval"?: boolean,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sessions": {
                  Row: {
                    "active_from": string,"active_until": string | null,"address": string | null,"booking_closes_hours_before": number,"booking_opens_hours_before": number,"cancel_deadline_hours": number,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"cover_path": string | null,"created_at": string,"created_by": string | null,"currency": string,"description": string | null,"id": string,"location_label": string | null,"location_mode": Database["public"]['Enums']["location_mode"],"max_bookings_per_user": number,"max_slots": number,"min_slots": number | null,"price_cents": number,"pricing_note": string | null,"property_id": string | null,"session_type_id": string,"slug": string,"status": Database["public"]['Enums']["session_status"],"summary": string | null,"title": string,"unit_id": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active_from"?: string,"active_until"?: string | null,"address"?: string | null,"booking_closes_hours_before"?: number,"booking_opens_hours_before"?: number,"cancel_deadline_hours"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"id"?: string,"location_label"?: string | null,"location_mode"?: Database["public"]['Enums']["location_mode"],"max_bookings_per_user"?: number,"max_slots"?: number,"min_slots"?: number | null,"price_cents"?: number,"pricing_note"?: string | null,"property_id"?: string | null,"session_type_id": string,"slug": string,"status"?: Database["public"]['Enums']["session_status"],"summary"?: string | null,"title": string,"unit_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "active_from"?: string,"active_until"?: string | null,"address"?: string | null,"booking_closes_hours_before"?: number,"booking_opens_hours_before"?: number,"cancel_deadline_hours"?: number,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"id"?: string,"location_label"?: string | null,"location_mode"?: Database["public"]['Enums']["location_mode"],"max_bookings_per_user"?: number,"max_slots"?: number,"min_slots"?: number | null,"price_cents"?: number,"pricing_note"?: string | null,"property_id"?: string | null,"session_type_id"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["session_status"],"summary"?: string | null,"title"?: string,"unit_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sessions_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_session_type_id_fkey"
      columns: ["session_type_id"]
isOneToOne: false
      referencedRelation: "session_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"settings_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity_id": string,"id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id": string,"id"?: string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity_id"?: string,"id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "settings_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"unit_photos": {
                  Row: {
                    "created_at": string,"id": string,"position": number,"storage_path": string,"unit_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"position"?: number,"storage_path": string,"unit_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"position"?: number,"storage_path"?: string,"unit_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "unit_photos_unit_id_fkey"
      columns: ["unit_id"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["id"]
    }
                  ]
                },"units": {
                  Row: {
                    "available_from": string | null,"created_at": string,"description": string | null,"id": string,"label": string,"property_id": string,"rent_cents": number | null,"rooms": number | null,"status": Database["public"]['Enums']["unit_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available_from"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"label": string,"property_id": string,"rent_cents"?: number | null,"rooms"?: number | null,"status"?: Database["public"]['Enums']["unit_status"],"updated_at"?: string
                  }
                  Update: {
                    "available_from"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"label"?: string,"property_id"?: string,"rent_cents"?: number | null,"rooms"?: number | null,"status"?: Database["public"]['Enums']["unit_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "units_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"waitlist_entries": {
                  Row: {
                    "created_at": string,"id": string,"notified_at": string | null,"occurrence_id": string,"position": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"notified_at"?: string | null,"occurrence_id": string,"position": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"notified_at"?: string | null,"occurrence_id"?: string,"position"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_entries_occurrence_id_fkey"
      columns: ["occurrence_id"]
isOneToOne: false
      referencedRelation: "session_occurrences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "waitlist_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "custom_access_token_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"record_login_event":
{ Args: { "p_email"?: string,"p_event": Database["public"]['Enums']["login_event_kind"],"p_ip"?: unknown,"p_user_agent"?: string,"p_user_id"?: string }; Returns: undefined
                           }
          }
          Enums: {
            "account_status": "active"|"rejected"|"suspended"|"banned","app_role": "user"|"client"|"staff"|"admin","audience": "owner"|"tenant","booking_source": "web"|"admin","booking_status": "pending"|"confirmed"|"cancelled_by_client"|"cancelled_by_admin"|"cancelled_session"|"attended"|"no_show","email_status": "queued"|"sent"|"failed"|"bounced","exception_kind": "closed"|"extra"|"capacity","location_mode": "on_site"|"phone"|"video","login_event_kind": "login"|"login_failed"|"logout"|"password_reset","occurrence_source": "rule"|"exception"|"manual","occurrence_status": "scheduled"|"full"|"cancelled"|"completed","session_status": "draft"|"published"|"paused"|"archived","unit_status": "available"|"rented"|"off_market"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_status": ["active", "rejected", "suspended", "banned"],"app_role": ["user", "client", "staff", "admin"],"audience": ["owner", "tenant"],"booking_source": ["web", "admin"],"booking_status": ["pending", "confirmed", "cancelled_by_client", "cancelled_by_admin", "cancelled_session", "attended", "no_show"],"email_status": ["queued", "sent", "failed", "bounced"],"exception_kind": ["closed", "extra", "capacity"],"location_mode": ["on_site", "phone", "video"],"login_event_kind": ["login", "login_failed", "logout", "password_reset"],"occurrence_source": ["rule", "exception", "manual"],"occurrence_status": ["scheduled", "full", "cancelled", "completed"],"session_status": ["draft", "published", "paused", "archived"],"unit_status": ["available", "rented", "off_market"]
          }
        }
} as const
