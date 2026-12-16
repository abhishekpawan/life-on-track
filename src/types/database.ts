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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_config: {
        Row: {
          description: string | null
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          value: string
        }
        Update: {
          description?: string | null
          key?: string
          value?: string
        }
        Relationships: []
      }
      app_logs: {
        Row: {
          app_version: string | null
          context: NonNullable<Json>
          count: number
          event: string
          first_ts: string
          id: number
          last_ts: string
          level: string
          message: string
          platform: string | null
          request_id: string | null
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          context?: NonNullable<Json>
          count?: number
          event: string
          first_ts?: string
          id?: never
          last_ts?: string
          level: string
          message?: string
          platform?: string | null
          request_id?: string | null
          source: string
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          context?: NonNullable<Json>
          count?: number
          event?: string
          first_ts?: string
          id?: never
          last_ts?: string
          level?: string
          message?: string
          platform?: string | null
          request_id?: string | null
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      body_weights: {
        Row: {
          created_at: string
          day: string
          kg: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          kg: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          kg?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      eaten_entries: {
        Row: {
          created_at: string
          day: string
          food_item_id: string | null
          id: string
          kind: string
          meal_id: string | null
          note: string | null
          reason: string
          servings: number | null
          slot: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          food_item_id?: string | null
          id?: string
          kind: string
          meal_id?: string | null
          note?: string | null
          reason: string
          servings?: number | null
          slot: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          food_item_id?: string | null
          id?: string
          kind?: string
          meal_id?: string | null
          note?: string | null
          reason?: string
          servings?: number | null
          slot?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "eaten_entries_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eaten_entries_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          catalogue_id: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_favourite: boolean
          kind: string
          measure: string
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          catalogue_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          kind?: string
          measure?: string
          name: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          catalogue_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          kind?: string
          measure?: string
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      food_items: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          is_favourite: boolean
          kcal: number | null
          name: string
          notes: string | null
          protein_g: number | null
          serving: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          kcal?: number | null
          name: string
          notes?: string | null
          protein_g?: number | null
          serving?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          kcal?: number | null
          name?: string
          notes?: string | null
          protein_g?: number | null
          serving?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_items: {
        Row: {
          food_item_id: string
          id: string
          meal_id: string
          position: number
          servings: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          food_item_id: string
          id?: string
          meal_id: string
          position: number
          servings?: number
          user_id?: string
        }
        Update: {
          food_item_id?: string
          id?: string
          meal_id?: string
          position?: number
          servings?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_items_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_items_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          is_favourite: boolean
          name: string
          notes: string | null
          slots: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          name: string
          notes?: string | null
          slots?: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          name?: string
          notes?: string | null
          slots?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_entries: {
        Row: {
          created_at: string
          day: string
          food_item_id: string | null
          id: string
          kind: string
          meal_id: string | null
          note: string | null
          position: number
          servings: number | null
          slot: string
          updated_at: string
          user_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          food_item_id?: string | null
          id?: string
          kind: string
          meal_id?: string | null
          note?: string | null
          position?: number
          servings?: number | null
          slot: string
          updated_at?: string
          user_id?: string
          workout_id?: string | null
        }
        Update: {
          created_at?: string
          day?: string
          food_item_id?: string | null
          id?: string
          kind?: string
          meal_id?: string | null
          note?: string | null
          position?: number
          servings?: number | null
          slot?: string
          updated_at?: string
          user_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_entries_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_entries_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_entries_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      session_sets: {
        Row: {
          distance_m: number | null
          exercise_id: string
          id: string
          reps: number | null
          seconds: number | null
          session_id: string
          set_no: number
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          distance_m?: number | null
          exercise_id: string
          id?: string
          reps?: number | null
          seconds?: number | null
          session_id: string
          set_no: number
          user_id?: string
          weight_kg?: number | null
        }
        Update: {
          distance_m?: number | null
          exercise_id?: string
          id?: string
          reps?: number | null
          seconds?: number | null
          session_id?: string
          set_no?: number
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "session_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      slot_checks: {
        Row: {
          checked_at: string
          day: string
          slot: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          day: string
          slot: string
          status: string
          user_id?: string
        }
        Update: {
          checked_at?: string
          day?: string
          slot?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      step_days: {
        Row: {
          created_at: string
          day: string
          steps: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          steps: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          steps?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      template_entries: {
        Row: {
          food_item_id: string | null
          id: string
          kind: string
          meal_id: string | null
          note: string | null
          position: number
          servings: number | null
          slot: string
          template_id: string
          user_id: string
          weekday: number
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          food_item_id?: string | null
          id?: string
          kind: string
          meal_id?: string | null
          note?: string | null
          position?: number
          servings?: number | null
          slot: string
          template_id: string
          user_id?: string
          weekday: number
          workout_id?: string | null
        }
        Update: {
          food_item_id?: string | null
          id?: string
          kind?: string
          meal_id?: string | null
          note?: string | null
          position?: number
          servings?: number | null
          slot?: string
          template_id?: string
          user_id?: string
          weekday?: number
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template_entries_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_entries_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_entries_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "week_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_entries_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          activity_level: string | null
          birth_date: string | null
          breakfast_time: string
          dinner_time: string
          glass_ml: number
          goal_weight_kg: number | null
          height_cm: number | null
          kcal_target: number | null
          lunch_time: string
          remind_plan_week: boolean
          remind_slots: boolean
          remind_workout: boolean
          sex: string | null
          slots_enabled: string[]
          snacks_time: string
          step_goal: number
          track_steps: boolean
          track_water: boolean
          track_weight: boolean
          updated_at: string
          user_id: string
          water_goal: number
          weekly_loss_kg: number | null
          workout_reminder_time: string
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          birth_date?: string | null
          breakfast_time?: string
          dinner_time?: string
          glass_ml?: number
          goal_weight_kg?: number | null
          height_cm?: number | null
          kcal_target?: number | null
          lunch_time?: string
          remind_plan_week?: boolean
          remind_slots?: boolean
          remind_workout?: boolean
          sex?: string | null
          slots_enabled?: string[]
          snacks_time?: string
          step_goal?: number
          track_steps?: boolean
          track_water?: boolean
          track_weight?: boolean
          updated_at?: string
          user_id?: string
          water_goal?: number
          weekly_loss_kg?: number | null
          workout_reminder_time?: string
        }
        Update: {
          activity_level?: string | null
          birth_date?: string | null
          breakfast_time?: string
          dinner_time?: string
          glass_ml?: number
          goal_weight_kg?: number | null
          height_cm?: number | null
          kcal_target?: number | null
          lunch_time?: string
          remind_plan_week?: boolean
          remind_slots?: boolean
          remind_workout?: boolean
          sex?: string | null
          slots_enabled?: string[]
          snacks_time?: string
          step_goal?: number
          track_steps?: boolean
          track_water?: boolean
          track_weight?: boolean
          updated_at?: string
          user_id?: string
          water_goal?: number
          weekly_loss_kg?: number | null
          workout_reminder_time?: string
        }
        Relationships: []
      }
      water_days: {
        Row: {
          created_at: string
          day: string
          glasses: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          glasses: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          glasses?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      week_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          exercise_id: string
          id: string
          position: number
          rest_seconds: number | null
          target_distance_m: number | null
          target_reps: number | null
          target_seconds: number | null
          target_sets: number | null
          target_weight_kg: number | null
          user_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          position: number
          rest_seconds?: number | null
          target_distance_m?: number | null
          target_reps?: number | null
          target_seconds?: number | null
          target_sets?: number | null
          target_weight_kg?: number | null
          user_id?: string
          workout_id: string
        }
        Update: {
          exercise_id?: string
          id?: string
          position?: number
          rest_seconds?: number | null
          target_distance_m?: number | null
          target_reps?: number | null
          target_seconds?: number | null
          target_sets?: number | null
          target_weight_kg?: number | null
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          created_at: string
          day: string
          duration_min: number | null
          id: string
          note: string | null
          plan_entry_id: string | null
          status: string
          updated_at: string
          user_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          duration_min?: number | null
          id?: string
          note?: string | null
          plan_entry_id?: string | null
          status: string
          updated_at?: string
          user_id?: string
          workout_id?: string | null
        }
        Update: {
          created_at?: string
          day?: string
          duration_min?: number | null
          id?: string
          note?: string | null
          plan_entry_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_plan_entry_id_fkey"
            columns: ["plan_entry_id"]
            isOneToOne: false
            referencedRelation: "plan_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          is_favourite: boolean
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          name: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favourite?: boolean
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_template: {
        Args: { p_mode: string; p_monday: string; p_template_id: string }
        Returns: number
      }
      check_mode: { Args: { p_mode: string }; Returns: undefined }
      check_monday: { Args: { p_day: string }; Returns: undefined }
      cleanup_app_logs: { Args: Record<PropertyKey, never>; Returns: undefined }
      clear_days: { Args: { p_from: string; p_to: string }; Returns: number }
      config_int: {
        Args: { p_default: number; p_key: string }
        Returns: number
      }
      copy_day: {
        Args: { p_from: string; p_mode: string; p_to: string[] }
        Returns: number
      }
      copy_week: {
        Args: { p_from_monday: string; p_mode: string; p_to_monday: string }
        Returns: number
      }
      log_event: {
        Args: {
          p_app_version: string
          p_context: Json
          p_event: string
          p_level: string
          p_message: string
          p_platform: string
          p_request_id: string
        }
        Returns: undefined
      }
      plan_target_live: {
        Args: {
          p_food: string
          p_kind: string
          p_meal: string
          p_workout: string
        }
        Returns: boolean
      }
      save_meal: {
        Args: {
          p_id: string
          p_is_favourite: boolean
          p_items: Json
          p_name: string
          p_notes: string
          p_slots: string[]
        }
        Returns: string
      }
      save_session: {
        Args: {
          p_day: string
          p_duration_min: number
          p_id: string
          p_note: string
          p_plan_entry_id: string
          p_sets: Json
          p_status: string
          p_workout_id: string
        }
        Returns: string
      }
      save_week_as_template: {
        Args: { p_monday: string; p_name: string }
        Returns: string
      }
      save_workout: {
        Args: {
          p_id: string
          p_is_favourite: boolean
          p_items: Json
          p_name: string
          p_notes: string
        }
        Returns: string
      }
      set_slot_check: {
        Args: { p_day: string; p_slot: string; p_status: string; p_swap: Json }
        Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
