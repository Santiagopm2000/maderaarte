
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
            "activity_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_name": string,"created_at": string,"entity": string,"entity_id": string,"id": number,"lead_id": string | null,"summary": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_name": string,"created_at"?: string,"entity": string,"entity_id": string,"id"?: never,"lead_id"?: string | null,"summary": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_name"?: string,"created_at"?: string,"entity"?: string,"entity_id"?: string,"id"?: never,"lead_id"?: string | null,"summary"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "address": string | null,"assigned_to": string | null,"check_in_at": string | null,"created_at": string,"created_by": string | null,"ends_at": string,"finished_at": string | null,"id": string,"lead_id": string,"notes": string | null,"reminder_at": string | null,"result_note": string | null,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"],"type": Database["public"]['Enums']["appointment_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"assigned_to"?: string | null,"check_in_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"finished_at"?: string | null,"id"?: string,"lead_id": string,"notes"?: string | null,"reminder_at"?: string | null,"result_note"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"],"type": Database["public"]['Enums']["appointment_type"],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"assigned_to"?: string | null,"check_in_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"finished_at"?: string | null,"id"?: string,"lead_id"?: string,"notes"?: string | null,"reminder_at"?: string | null,"result_note"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"],"type"?: Database["public"]['Enums']["appointment_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"client_portals": {
                  Row: {
                    "client_id": string,"created_at": string,"last_seen_at": string | null,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"last_seen_at"?: string | null,"token": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"last_seen_at"?: string | null,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_portals_client_id_fkey"
      columns: ["client_id"]
isOneToOne: true
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_portals_client_id_fkey"
      columns: ["client_id"]
isOneToOne: true
      referencedRelation: "project_overview"
      referencedColumns: ["client_id"]
    }
                  ]
                },"clients": {
                  Row: {
                    "address": string | null,"city": string | null,"created_at": string,"created_by": string | null,"document": string | null,"email": string | null,"id": string,"name": string,"notes": string | null,"phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"phone": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"contracts": {
                  Row: {
                    "code": string,"content_hash": string,"created_at": string,"id": string,"project_id": string,"quote_id": string,"signature_image": string | null,"signed_at": string | null,"signer_document": string | null,"signer_ip": string | null,"signer_name": string | null,"signer_user_agent": string | null,"snapshot": NonNullable<Json>,"status": Database["public"]['Enums']["contract_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"content_hash": string,"created_at"?: string,"id"?: string,"project_id": string,"quote_id": string,"signature_image"?: string | null,"signed_at"?: string | null,"signer_document"?: string | null,"signer_ip"?: string | null,"signer_name"?: string | null,"signer_user_agent"?: string | null,"snapshot": NonNullable<Json>,"status"?: Database["public"]['Enums']["contract_status"]
                  }
                  Update: {
                    "code"?: string,"content_hash"?: string,"created_at"?: string,"id"?: string,"project_id"?: string,"quote_id"?: string,"signature_image"?: string | null,"signed_at"?: string | null,"signer_document"?: string | null,"signer_ip"?: string | null,"signer_name"?: string | null,"signer_user_agent"?: string | null,"snapshot"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["contract_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "contracts_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_finance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_quote_id_fkey"
      columns: ["quote_id"]
isOneToOne: true
      referencedRelation: "quotes"
      referencedColumns: ["id"]
    }
                  ]
                },"counters": {
                  Row: {
                    "last_value": number,"prefix": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "last_value"?: number,"prefix": string,"year": number
                  }
                  Update: {
                    "last_value"?: number,"prefix"?: string,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                },"documents": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expense_id": string | null,"id": string,"kind": Database["public"]['Enums']["document_kind"],"lead_id": string,"mime_type": string,"name": string,"payment_id": string | null,"production_stage_id": string | null,"size_bytes": number,"storage_path": string,"visible_to_client": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expense_id"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["document_kind"],"lead_id": string,"mime_type": string,"name": string,"payment_id"?: string | null,"production_stage_id"?: string | null,"size_bytes": number,"storage_path": string,"visible_to_client"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expense_id"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["document_kind"],"lead_id"?: string,"mime_type"?: string,"name"?: string,"payment_id"?: string | null,"production_stage_id"?: string | null,"size_bytes"?: number,"storage_path"?: string,"visible_to_client"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_production_stage_id_fkey"
      columns: ["production_stage_id"]
isOneToOne: false
      referencedRelation: "production_stages"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"category": Database["public"]['Enums']["cost_kind"],"created_at": string,"created_by": string | null,"description": string,"id": string,"project_id": string,"spent_on": string,"supplier": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category": Database["public"]['Enums']["cost_kind"],"created_at"?: string,"created_by"?: string | null,"description": string,"id"?: string,"project_id": string,"spent_on": string,"supplier"?: string | null
                  }
                  Update: {
                    "amount"?: number,"category"?: Database["public"]['Enums']["cost_kind"],"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"project_id"?: string,"spent_on"?: string,"supplier"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_finance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "assigned_to": string | null,"client_id": string,"code": string,"created_at": string,"created_by": string | null,"description": string,"final_measures": NonNullable<Json>,"final_measures_at": string | null,"final_measures_by": string | null,"furniture_type": Database["public"]['Enums']["furniture_type"],"id": string,"initial_measures": NonNullable<Json>,"lost_reason": string | null,"site_address": string | null,"source": string,"stage": Database["public"]['Enums']["lead_stage"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"client_id": string,"code": string,"created_at"?: string,"created_by"?: string | null,"description"?: string,"final_measures"?: NonNullable<Json>,"final_measures_at"?: string | null,"final_measures_by"?: string | null,"furniture_type": Database["public"]['Enums']["furniture_type"],"id"?: string,"initial_measures"?: NonNullable<Json>,"lost_reason"?: string | null,"site_address"?: string | null,"source"?: string,"stage"?: Database["public"]['Enums']["lead_stage"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"client_id"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string,"final_measures"?: NonNullable<Json>,"final_measures_at"?: string | null,"final_measures_by"?: string | null,"furniture_type"?: Database["public"]['Enums']["furniture_type"],"id"?: string,"initial_measures"?: NonNullable<Json>,"lost_reason"?: string | null,"site_address"?: string | null,"source"?: string,"stage"?: Database["public"]['Enums']["lead_stage"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["client_id"]
    },{
      foreignKeyName: "leads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_final_measures_by_fkey"
      columns: ["final_measures_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"materials": {
                  Row: {
                    "active": boolean,"id": string,"kind": Database["public"]['Enums']["cost_kind"],"name": string,"supplier": string | null,"tier": Database["public"]['Enums']["material_tier"],"unit": Database["public"]['Enums']["unit_kind"],"unit_cost": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"kind"?: Database["public"]['Enums']["cost_kind"],"name": string,"supplier"?: string | null,"tier": Database["public"]['Enums']["material_tier"],"unit": Database["public"]['Enums']["unit_kind"],"unit_cost": number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"kind"?: Database["public"]['Enums']["cost_kind"],"name"?: string,"supplier"?: string | null,"tier"?: Database["public"]['Enums']["material_tier"],"unit"?: Database["public"]['Enums']["unit_kind"],"unit_cost"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"outbox_events": {
                  Row: {
                    "attempts": number,"created_at": string,"dedupe_key": string | null,"delivered_at": string | null,"id": string,"last_error": string | null,"next_attempt_at": string,"payload": NonNullable<Json>,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"dedupe_key"?: string | null,"delivered_at"?: string | null,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"payload": NonNullable<Json>,"type": string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"dedupe_key"?: string | null,"delivered_at"?: string | null,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"payload"?: NonNullable<Json>,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"id": string,"kind": Database["public"]['Enums']["payment_kind"],"method": Database["public"]['Enums']["payment_method"],"paid_on": string,"project_id": string,"reference": string | null,"rejection_reason": string | null,"status": Database["public"]['Enums']["payment_status"],"validated_at": string | null,"validated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["payment_kind"],"method": Database["public"]['Enums']["payment_method"],"paid_on": string,"project_id": string,"reference"?: string | null,"rejection_reason"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"validated_at"?: string | null,"validated_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["payment_kind"],"method"?: Database["public"]['Enums']["payment_method"],"paid_on"?: string,"project_id"?: string,"reference"?: string | null,"rejection_reason"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"validated_at"?: string | null,"validated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_finance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_validated_by_fkey"
      columns: ["validated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"production_stages": {
                  Row: {
                    "finished_at": string | null,"id": string,"note": string | null,"stage": Database["public"]['Enums']["production_stage"],"started_at": string,"updated_by": string | null,"work_order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "finished_at"?: string | null,"id"?: string,"note"?: string | null,"stage": Database["public"]['Enums']["production_stage"],"started_at"?: string,"updated_by"?: string | null,"work_order_id": string
                  }
                  Update: {
                    "finished_at"?: string | null,"id"?: string,"note"?: string | null,"stage"?: Database["public"]['Enums']["production_stage"],"started_at"?: string,"updated_by"?: string | null,"work_order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "production_stages_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "production_stages_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["work_order_id"]
    },{
      foreignKeyName: "production_stages_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "cancel_reason": string | null,"code": string,"created_at": string,"delivered_at": string | null,"id": string,"lead_id": string,"name": string,"status": Database["public"]['Enums']["project_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"code": string,"created_at"?: string,"delivered_at"?: string | null,"id"?: string,"lead_id": string,"name": string,"status"?: Database["public"]['Enums']["project_status"],"updated_at"?: string
                  }
                  Update: {
                    "cancel_reason"?: string | null,"code"?: string,"created_at"?: string,"delivered_at"?: string | null,"id"?: string,"lead_id"?: string,"name"?: string,"status"?: Database["public"]['Enums']["project_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: true
      referencedRelation: "leads"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_items": {
                  Row: {
                    "billed_quantity": number,"depth_cm": number | null,"description": string,"height_cm": number | null,"id": string,"kind": Database["public"]['Enums']["cost_kind"],"line_cost": number,"material_id": string | null,"position": number,"quantity": number,"quote_id": string,"unit": Database["public"]['Enums']["unit_kind"],"unit_cost": number,"width_cm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "billed_quantity"?: number,"depth_cm"?: number | null,"description": string,"height_cm"?: number | null,"id"?: string,"kind": Database["public"]['Enums']["cost_kind"],"line_cost"?: number,"material_id"?: string | null,"position"?: number,"quantity": number,"quote_id": string,"unit": Database["public"]['Enums']["unit_kind"],"unit_cost": number,"width_cm"?: number | null
                  }
                  Update: {
                    "billed_quantity"?: number,"depth_cm"?: number | null,"description"?: string,"height_cm"?: number | null,"id"?: string,"kind"?: Database["public"]['Enums']["cost_kind"],"line_cost"?: number,"material_id"?: string | null,"position"?: number,"quantity"?: number,"quote_id"?: string,"unit"?: Database["public"]['Enums']["unit_kind"],"unit_cost"?: number,"width_cm"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_items_material_id_fkey"
      columns: ["material_id"]
isOneToOne: false
      referencedRelation: "materials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_items_quote_id_fkey"
      columns: ["quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id"]
    }
                  ]
                },"quotes": {
                  Row: {
                    "approved_at": string | null,"approved_by_name": string | null,"approved_via": string | null,"balance_amount": number,"code": string,"cost_hardware": number,"cost_labor": number,"cost_material": number,"cost_other": number,"cost_total": number,"cost_transport": number,"created_at": string,"created_by": string | null,"delivery_days": number,"deposit_amount": number,"deposit_percent": number,"estimated_profit": number,"id": string,"margin_percent": number,"project_id": string,"scope": string,"sent_at": string | null,"status": Database["public"]['Enums']["quote_status"],"subtotal": number,"tax_amount": number,"tax_rate": number,"tier": Database["public"]['Enums']["material_tier"],"total": number,"updated_at": string,"valid_until": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by_name"?: string | null,"approved_via"?: string | null,"balance_amount"?: number,"code": string,"cost_hardware"?: number,"cost_labor"?: number,"cost_material"?: number,"cost_other"?: number,"cost_total"?: number,"cost_transport"?: number,"created_at"?: string,"created_by"?: string | null,"delivery_days": number,"deposit_amount"?: number,"deposit_percent"?: number,"estimated_profit"?: number,"id"?: string,"margin_percent": number,"project_id": string,"scope"?: string,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["quote_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate": number,"tier": Database["public"]['Enums']["material_tier"],"total"?: number,"updated_at"?: string,"valid_until"?: string | null,"version"?: number
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by_name"?: string | null,"approved_via"?: string | null,"balance_amount"?: number,"code"?: string,"cost_hardware"?: number,"cost_labor"?: number,"cost_material"?: number,"cost_other"?: number,"cost_total"?: number,"cost_transport"?: number,"created_at"?: string,"created_by"?: string | null,"delivery_days"?: number,"deposit_amount"?: number,"deposit_percent"?: number,"estimated_profit"?: number,"id"?: string,"margin_percent"?: number,"project_id"?: string,"scope"?: string,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["quote_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate"?: number,"tier"?: Database["public"]['Enums']["material_tier"],"total"?: number,"updated_at"?: string,"valid_until"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotes_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_finance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotes_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotes_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "address": string,"city": string,"company_name": string,"contract_terms": string,"delivery_days": number,"email": string,"id": boolean,"margin_media": number,"margin_premium": number,"phone": string,"quote_valid_days": number,"reminder_hours": number,"tax_id": string,"tax_rate": number,"timezone": string,"warning_days": number,"whatsapp": string,"work_days": (number)[],"workday_end": string,"workday_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string,"city"?: string,"company_name"?: string,"contract_terms"?: string,"delivery_days"?: number,"email"?: string,"id"?: boolean,"margin_media"?: number,"margin_premium"?: number,"phone"?: string,"quote_valid_days"?: number,"reminder_hours"?: number,"tax_id"?: string,"tax_rate"?: number,"timezone"?: string,"warning_days"?: number,"whatsapp"?: string,"work_days"?: (number)[],"workday_end"?: string,"workday_start"?: string
                  }
                  Update: {
                    "address"?: string,"city"?: string,"company_name"?: string,"contract_terms"?: string,"delivery_days"?: number,"email"?: string,"id"?: boolean,"margin_media"?: number,"margin_premium"?: number,"phone"?: string,"quote_valid_days"?: number,"reminder_hours"?: number,"tax_id"?: string,"tax_rate"?: number,"timezone"?: string,"warning_days"?: number,"whatsapp"?: string,"work_days"?: (number)[],"workday_end"?: string,"workday_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"users": {
                  Row: {
                    "active": boolean,"created_at": string,"email": string,"full_name": string,"id": string,"phone": string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"email": string,"full_name": string,"id": string,"phone"?: string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    
                  ]
                },"web_requests": {
                  Row: {
                    "created_at": string,"id": number,"ip_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"ip_hash": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"ip_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"work_orders": {
                  Row: {
                    "code": string,"created_at": string,"delivered_at": string | null,"due_date": string,"id": string,"notes": string,"project_id": string,"quote_id": string,"responsible_id": string | null,"stage": Database["public"]['Enums']["production_stage"],"start_date": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"delivered_at"?: string | null,"due_date": string,"id"?: string,"notes"?: string,"project_id": string,"quote_id": string,"responsible_id"?: string | null,"stage"?: Database["public"]['Enums']["production_stage"],"start_date": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"delivered_at"?: string | null,"due_date"?: string,"id"?: string,"notes"?: string,"project_id"?: string,"quote_id"?: string,"responsible_id"?: string | null,"stage"?: Database["public"]['Enums']["production_stage"],"start_date"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_orders_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "project_finance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "project_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_quote_id_fkey"
      columns: ["quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_responsible_id_fkey"
      columns: ["responsible_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "project_finance": {
                  Row: {
                    "approved_at": string | null,"client_name": string,"client_phone": string,"code": string,"collected": number,"deposit_amount": number,"deposits": number,"estimated_cost": number,"estimated_profit": number,"id": string,"in_review": number,"name": string,"real_cost": number,"real_hardware": number,"real_labor": number,"real_margin": number | null,"real_material": number,"real_other": number,"real_profit": number | null,"real_transport": number,"receivable": number | null,"signed_at": string | null,"sold_subtotal": number,"sold_total": number,"status": Database["public"]['Enums']["project_status"]
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"project_overview": {
                  Row: {
                    "assigned_to": string | null,"board_column": string | null,"client_id": string,"client_name": string,"client_phone": string,"code": string,"created_at": string,"delivered_at": string | null,"due_date": string | null,"furniture_type": Database["public"]['Enums']["furniture_type"],"id": string,"lead_id": string,"name": string,"responsible_id": string | null,"stage": Database["public"]['Enums']["production_stage"] | null,"start_date": string | null,"status": Database["public"]['Enums']["project_status"],"traffic_light": string | null,"work_order_code": string | null,"work_order_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "leads_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: true
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_responsible_id_fkey"
      columns: ["responsible_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "actor_name":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"advance_lead":
{ Args: { "p_lead": string,"p_stage": Database["public"]['Enums']["lead_stage"] }; Returns: undefined
                           },
"app_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["user_role"]
                           },
"approve_quote":
{ Args: { "p_name": string,"p_quote": string,"p_via": string }; Returns: string
                           },
"chat_allowed":
{ Args: { "p_ip_hash": string }; Returns: boolean
                           }
,"available_slots":
{ Args: { "p_date": string,"p_ignore"?: string,"p_minutes"?: number,"p_user"?: string }; Returns: {
              "ends_at": string,"starts_at": string
            }[]
                           },
"can_use_document":
{ Args: { "k": Database["public"]['Enums']["document_kind"] }; Returns: boolean
                           },
"cancel_project":
{ Args: { "p_project": string,"p_reason": string }; Returns: undefined
                           },
"claim_events":
{ Args: { "p_limit"?: number }; Returns: {
              "attempts": number,
"created_at": string,
"dedupe_key": string | null,
"delivered_at": string | null,
"id": string,
"last_error": string | null,
"next_attempt_at": string,
"payload": NonNullable<Json>,
"type": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "outbox_events"
        isOneToOne: false
        isSetofReturn: true
      } },
"duplicate_quote":
{ Args: { "p_quote": string }; Returns: string
                           },
"emit_event":
{ Args: { "p_data": Json,"p_dedupe"?: string,"p_lead": string,"p_type": string }; Returns: undefined
                           },
"fail":
{ Args: { "msg": string }; Returns: undefined
                           },
"format_cop":
{ Args: { "n": number }; Returns: string
                           },
"has_role":
{ Args: { "roles": (Database["public"]['Enums']["user_role"])[] }; Returns: boolean
                           },
"is_service":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"label":
{ Args: { "v": unknown }; Returns: string
                           },
"lead_context":
{ Args: { "p_lead": string }; Returns: Json
                           },
"local_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"log_activity":
{ Args: { "p_action": string,"p_entity": string,"p_id": string,"p_lead": string,"p_summary": string }; Returns: undefined
                           },
"next_code":
{ Args: { "p_prefix": string }; Returns: string
                           },
"normalize_phone":
{ Args: { "p": string }; Returns: string
                           },
"regenerate_portal":
{ Args: { "p_client": string }; Returns: undefined
                           },
"register_prospect":
{ Args: { "p": Json,"p_ip_hash"?: string }; Returns: Json
                           },
"reject_quote":
{ Args: { "p_quote": string }; Returns: undefined
                           },
"require_role":
{ Args: { "roles": (Database["public"]['Enums']["user_role"])[] }; Returns: undefined
                           },
"review_payment":
{ Args: { "p_approve": boolean,"p_payment": string,"p_reason"?: string }; Returns: string
                           },
"run_jobs":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"save_final_measures":
{ Args: { "p_lead": string,"p_measures": Json }; Returns: undefined
                           },
"save_quote":
{ Args: { "p": Json,"p_lead": string,"p_quote": string }; Returns: string
                           },
"send_quote":
{ Args: { "p_quote": string }; Returns: undefined
                           },
"set_production_stage":
{ Args: { "p_note"?: string,"p_stage": Database["public"]['Enums']["production_stage"],"p_work_order": string }; Returns: string
                           },
"sign_contract":
{ Args: { "p_contract": string,"p_document": string,"p_ip": string,"p_name": string,"p_signature": string,"p_user_agent": string }; Returns: undefined
                           },
"storage_kind":
{ Args: { "path": string }; Returns: Database["public"]['Enums']["document_kind"]
                           },
"try_create_work_order":
{ Args: { "p_project": string }; Returns: string
                           },
"work_order_items":
{ Args: { "p_work_order": string }; Returns: {
              "depth_cm": number,"description": string,"height_cm": number,"kind": Database["public"]['Enums']["cost_kind"],"quantity": number,"unit": Database["public"]['Enums']["unit_kind"],"width_cm": number
            }[]
                           }
          }
          Enums: {
            "appointment_status": "solicitada"|"programada"|"en_curso"|"completada"|"incumplida"|"cancelada","appointment_type": "visita"|"medicion"|"instalacion"|"entrega","contract_status": "pendiente"|"firmado"|"anulado","cost_kind": "material"|"herraje"|"mano_obra"|"transporte"|"otro","document_kind": "foto"|"plano"|"evidencia"|"comprobante"|"audio"|"otro","furniture_type": "cocina"|"closet"|"puerta"|"bano"|"estudio"|"moldura"|"personalizado","lead_stage": "nuevo"|"contactado"|"visita"|"cotizado"|"negociacion"|"ganado"|"perdido","material_tier": "media"|"premium","payment_kind": "anticipo"|"abono"|"saldo","payment_method": "transferencia"|"efectivo"|"tarjeta"|"cheque"|"otro","payment_status": "por_validar"|"validado"|"rechazado","production_stage": "pendiente"|"corte"|"armado"|"acabados"|"listo_instalacion"|"instalacion"|"entregado","project_status": "cotizacion"|"contrato"|"produccion"|"entregado"|"cancelado","quote_status": "borrador"|"enviada"|"aprobada"|"rechazada"|"vencida","unit_kind": "m2"|"ml"|"lamina"|"unidad"|"juego"|"hora"|"dia","user_role": "admin"|"comercial"|"tecnico"|"contabilidad"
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
            "appointment_status": ["solicitada", "programada", "en_curso", "completada", "incumplida", "cancelada"],"appointment_type": ["visita", "medicion", "instalacion", "entrega"],"contract_status": ["pendiente", "firmado", "anulado"],"cost_kind": ["material", "herraje", "mano_obra", "transporte", "otro"],"document_kind": ["foto", "plano", "evidencia", "comprobante", "audio", "otro"],"furniture_type": ["cocina", "closet", "puerta", "bano", "estudio", "moldura", "personalizado"],"lead_stage": ["nuevo", "contactado", "visita", "cotizado", "negociacion", "ganado", "perdido"],"material_tier": ["media", "premium"],"payment_kind": ["anticipo", "abono", "saldo"],"payment_method": ["transferencia", "efectivo", "tarjeta", "cheque", "otro"],"payment_status": ["por_validar", "validado", "rechazado"],"production_stage": ["pendiente", "corte", "armado", "acabados", "listo_instalacion", "instalacion", "entregado"],"project_status": ["cotizacion", "contrato", "produccion", "entregado", "cancelado"],"quote_status": ["borrador", "enviada", "aprobada", "rechazada", "vencida"],"unit_kind": ["m2", "ml", "lamina", "unidad", "juego", "hora", "dia"],"user_role": ["admin", "comercial", "tecnico", "contabilidad"]
          }
        }
} as const
