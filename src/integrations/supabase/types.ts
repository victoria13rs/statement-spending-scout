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
      analyses: {
        Row: {
          banks: string[]
          created_at: string
          id: string
          is_test: boolean
          result: NonNullable<Json>
          saved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banks?: string[]
          created_at?: string
          id?: string
          is_test?: boolean
          result?: NonNullable<Json>
          saved?: boolean
          user_id?: string
        }
        Update: {
          banks?: string[]
          created_at?: string
          id?: string
          is_test?: boolean
          result?: NonNullable<Json>
          saved?: boolean
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          id: string
          is_test: boolean
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          is_test?: boolean
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          is_test?: boolean
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_payments: {
        Row: {
          analysis_id: string
          bank: string
          choice: string | null
          id: string
          is_test: boolean
          labels: NonNullable<Json>
          monthly: number
          months: number
          name: string
          payment_key: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          bank: string
          choice?: string | null
          id?: string
          is_test?: boolean
          labels?: NonNullable<Json>
          monthly: number
          months: number
          name: string
          payment_key: string
          total: number
          user_id?: string
        }
        Update: {
          analysis_id?: string
          bank?: string
          choice?: string | null
          id?: string
          is_test?: boolean
          labels?: NonNullable<Json>
          monthly?: number
          months?: number
          name?: string
          payment_key?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_payments_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          analysis_id: string
          bank: string
          category: string
          date: string
          description: string
          id: string
          is_test: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          analysis_id: string
          bank: string
          category: string
          date: string
          description: string
          id?: string
          is_test?: boolean
          user_id?: string
        }
        Update: {
          amount?: number
          analysis_id?: string
          bank?: string
          category?: string
          date?: string
          description?: string
          id?: string
          is_test?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      uploads: {
        Row: {
          analysis_id: string
          bank: string
          filename: string
          fingerprint: string
          id: string
          is_test: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          bank: string
          filename: string
          fingerprint: string
          id?: string
          is_test?: boolean
          user_id?: string
        }
        Update: {
          analysis_id?: string
          bank?: string
          filename?: string
          fingerprint?: string
          id?: string
          is_test?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uploads_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_analysis: {
        Args: { p_is_test: boolean; p_result: Json; p_uploads: Json }
        Returns: string
      }
      mark_payment: {
        Args: { p_analysis: string; p_choice: string; p_key: string }
        Returns: undefined
      }
      save_analysis: { Args: { p_analysis: string }; Returns: undefined }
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
