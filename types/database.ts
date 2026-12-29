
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
            "app_settings": {
                  Row: {
                    "setting_key": string,"setting_value": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "setting_key": string,"setting_value": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "setting_key"?: string,"setting_value"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"books": {
                  Row: {
                    "author": string | null,"completed_at": string | null,"created_at": string,"id": string,"started_at": string,"status": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"started_at"?: string,"status"?: string,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "author"?: string | null,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"started_at"?: string,"status"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "books_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_responses": {
                  Row: {
                    "challenge_id": string,"created_at": string,"id": string,"moderated_at": string | null,"moderated_by": string | null,"response": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_id": string,"created_at"?: string,"id"?: string,"moderated_at"?: string | null,"moderated_by"?: string | null,"response": string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "challenge_id"?: string,"created_at"?: string,"id"?: string,"moderated_at"?: string | null,"moderated_by"?: string | null,"response"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_responses_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "weekly_challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_responses_moderated_by_fkey"
      columns: ["moderated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_responses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"community_goals": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"end_date": string,"id": string,"start_date": string,"status": string,"target_pages": number,"title": string,"updated_at": string,"weekly_focus": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"end_date": string,"id"?: string,"start_date": string,"status"?: string,"target_pages": number,"title": string,"updated_at"?: string,"weekly_focus"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"end_date"?: string,"id"?: string,"start_date"?: string,"status"?: string,"target_pages"?: number,"title"?: string,"updated_at"?: string,"weekly_focus"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_goals_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_entries": {
                  Row: {
                    "check_in_id": string | null,"content": string,"created_at": string,"entry_date": string,"entry_type": string,"id": string,"related_book_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "check_in_id"?: string | null,"content": string,"created_at"?: string,"entry_date"?: string,"entry_type": string,"id"?: string,"related_book_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "check_in_id"?: string | null,"content"?: string,"created_at"?: string,"entry_date"?: string,"entry_type"?: string,"id"?: string,"related_book_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learning_entries_check_in_id_user_id_fkey"
      columns: ["check_in_id","user_id"]
isOneToOne: false
      referencedRelation: "reading_check_ins"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "learning_entries_related_book_id_user_id_fkey"
      columns: ["related_book_id","user_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "learning_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"onboarded_at": string | null,"role": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name": string,"id": string,"onboarded_at"?: string | null,"role"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"onboarded_at"?: string | null,"role"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reading_check_ins": {
                  Row: {
                    "book_name": string | null,"created_at": string,"id": string,"pages_read": number,"phone_distracted": boolean | null,"reading_date": string,"reflection": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_name"?: string | null,"created_at"?: string,"id"?: string,"pages_read": number,"phone_distracted"?: boolean | null,"reading_date": string,"reflection"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "book_name"?: string | null,"created_at"?: string,"id"?: string,"pages_read"?: number,"phone_distracted"?: boolean | null,"reading_date"?: string,"reflection"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reading_check_ins_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weekly_challenges": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string,"end_date": string,"id": string,"start_date": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description": string,"end_date": string,"id"?: string,"start_date": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string,"end_date"?: string,"id"?: string,"start_date"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "weekly_challenges_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "my_learning": {
                  Row: {
                    "book_name": string | null,"content": string | null,"entry_date": string | null,"entry_type": string | null,"id": string | null,"related_book_id": string | null,"source": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "admin_daily_series":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"admin_export_reading":
{ Args: { "p_from": string,"p_limit": number,"p_offset": number,"p_to": string }; Returns: Json
                           },
"admin_funnel":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"admin_goals":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_member_detail":
{ Args: { "p_member": string }; Returns: Json
                           },
"admin_members":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_sort"?: string,"p_status"?: string }; Returns: Json
                           },
"admin_overview":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"admin_responses":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_status"?: string }; Returns: Json
                           },
"admin_retention":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"admin_weekly_engagement":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"consume_rate_limit":
{ Args: { "p_bucket": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"get_active_challenge":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_community_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"moderate_response":
{ Args: { "p_id": string,"p_status": string }; Returns: undefined
                           },
"save_check_in":
{ Args: { "p_book"?: string,"p_date": string,"p_distracted": boolean,"p_pages": number,"p_reflection"?: string,"p_word"?: string }; Returns: string
                           },
"submit_challenge_response":
{ Args: { "p_challenge": string,"p_response": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
