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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      assignments: {
        Row: {
          assigned_at: string
          last_viewed_at: string | null
          student_id: string
          study_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          last_viewed_at?: string | null
          student_id: string
          study_id: string
        }
        Update: {
          assigned_at?: string
          last_viewed_at?: string | null
          student_id?: string
          study_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_study_id_fkey"
            columns: ["study_id"]
            isOneToOne: false
            referencedRelation: "studies"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          position?: number
        }
        Update: {
          id?: string
          name?: string
          position?: number
        }
        Relationships: []
      }
      chapters: {
        Row: {
          created_at: string
          id: string
          orientation: string
          pgn: string
          position: number
          source_game_id: string | null
          start_fen: string | null
          study_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          orientation?: string
          pgn?: string
          position?: number
          source_game_id?: string | null
          start_fen?: string | null
          study_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          orientation?: string
          pgn?: string
          position?: number
          source_game_id?: string | null
          start_fen?: string | null
          study_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_source_game_id_fkey"
            columns: ["source_game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapters_study_id_fkey"
            columns: ["study_id"]
            isOneToOne: false
            referencedRelation: "studies"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          chapter_id: string
          created_at: string
          fen: string | null
          id: string
          parent_id: string | null
          ply: number | null
          san: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          chapter_id: string
          created_at?: string
          fen?: string | null
          id?: string
          parent_id?: string | null
          ply?: number | null
          san?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          chapter_id?: string
          created_at?: string
          fen?: string | null
          id?: string
          parent_id?: string | null
          ply?: number | null
          san?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_attempts: {
        Row: {
          accepted_moves: NonNullable<Json>
          completed_at: string | null
          hints_used: number
          homework_id: string
          id: string
          item_id: string
          moves_played: NonNullable<Json>
          started_at: string
          status: string
          student_id: string
          time_spent_seconds: number
          updated_at: string
          wrong_moves: number
        }
        ComputedFields: never
        Insert: {
          accepted_moves?: NonNullable<Json>
          completed_at?: string | null
          hints_used?: number
          homework_id: string
          id?: string
          item_id: string
          moves_played?: NonNullable<Json>
          started_at?: string
          status?: string
          student_id: string
          time_spent_seconds?: number
          updated_at?: string
          wrong_moves?: number
        }
        Update: {
          accepted_moves?: NonNullable<Json>
          completed_at?: string | null
          hints_used?: number
          homework_id?: string
          id?: string
          item_id?: string
          moves_played?: NonNullable<Json>
          started_at?: string
          status?: string
          student_id?: string
          time_spent_seconds?: number
          updated_at?: string
          wrong_moves?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_attempts_homework_id_item_id_fkey"
            columns: ["homework_id", "item_id"]
            isOneToOne: false
            referencedRelation: "homework_items"
            referencedColumns: ["homework_id", "id"]
          },
          {
            foreignKeyName: "exercise_attempts_homework_id_student_id_fkey"
            columns: ["homework_id", "student_id"]
            isOneToOne: false
            referencedRelation: "homework_assignees"
            referencedColumns: ["homework_id", "student_id"]
          },
        ]
      }
      exercise_solutions: {
        Row: {
          accept_any_checkmate: boolean
          checkmate_moves: NonNullable<Json>
          exercise_id: string
          explanation: string | null
          hint: string | null
          lines: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accept_any_checkmate?: boolean
          checkmate_moves?: NonNullable<Json>
          exercise_id: string
          explanation?: string | null
          hint?: string | null
          lines: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          accept_any_checkmate?: boolean
          checkmate_moves?: NonNullable<Json>
          exercise_id?: string
          explanation?: string | null
          hint?: string | null
          lines?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_solutions_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: true
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          coach_id: string
          created_at: string
          difficulty: number
          fen: string
          id: string
          question: string
          source: NonNullable<Json>
          start_move_index: number | null
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_id: string
          created_at?: string
          difficulty?: number
          fen: string
          id?: string
          question: string
          source?: NonNullable<Json>
          start_move_index?: number | null
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          difficulty?: number
          fen?: string
          id?: string
          question?: string
          source?: NonNullable<Json>
          start_move_index?: number | null
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          black: string | null
          black_elo: number | null
          created_at: string
          date: string | null
          eco: string | null
          event: string | null
          fingerprint: string | null
          id: string
          opening: string | null
          owner_id: string
          pgn: string
          result: string | null
          student_id: string | null
          white: string | null
          white_elo: number | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          black?: string | null
          black_elo?: number | null
          created_at?: string
          date?: string | null
          eco?: string | null
          event?: string | null
          fingerprint?: string | null
          id?: string
          opening?: string | null
          owner_id: string
          pgn: string
          result?: string | null
          student_id?: string | null
          white?: string | null
          white_elo?: number | null
          year?: number | null
        }
        Update: {
          black?: string | null
          black_elo?: number | null
          created_at?: string
          date?: string | null
          eco?: string | null
          event?: string | null
          fingerprint?: string | null
          id?: string
          opening?: string | null
          owner_id?: string
          pgn?: string
          result?: string | null
          student_id?: string | null
          white?: string | null
          white_elo?: number | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "games_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_assignees: {
        Row: {
          coach_feedback: string | null
          completed_at: string | null
          created_at: string
          homework_id: string
          last_reminded_at: string | null
          reviewed_at: string | null
          started_at: string | null
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_feedback?: string | null
          completed_at?: string | null
          created_at?: string
          homework_id: string
          last_reminded_at?: string | null
          reviewed_at?: string | null
          started_at?: string | null
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          coach_feedback?: string | null
          completed_at?: string | null
          created_at?: string
          homework_id?: string
          last_reminded_at?: string | null
          reviewed_at?: string | null
          started_at?: string | null
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_assignees_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_assignees_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_chapter_progress: {
        Row: {
          homework_id: string
          item_id: string
          reviewed_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          homework_id: string
          item_id: string
          reviewed_at?: string
          student_id: string
        }
        Update: {
          homework_id?: string
          item_id?: string
          reviewed_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_chapter_progress_homework_id_item_id_fkey"
            columns: ["homework_id", "item_id"]
            isOneToOne: false
            referencedRelation: "homework_items"
            referencedColumns: ["homework_id", "id"]
          },
          {
            foreignKeyName: "homework_chapter_progress_homework_id_student_id_fkey"
            columns: ["homework_id", "student_id"]
            isOneToOne: false
            referencedRelation: "homework_assignees"
            referencedColumns: ["homework_id", "student_id"]
          },
        ]
      }
      homework_draft_students: {
        Row: {
          homework_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          homework_id: string
          student_id: string
        }
        Update: {
          homework_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_draft_students_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_draft_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_items: {
        Row: {
          chapter_id: string | null
          created_at: string
          exercise_id: string | null
          homework_id: string
          id: string
          item_type: string
          position: number
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          created_at?: string
          exercise_id?: string | null
          homework_id: string
          id?: string
          item_type: string
          position?: number
        }
        Update: {
          chapter_id?: string | null
          created_at?: string
          exercise_id?: string | null
          homework_id?: string
          id?: string
          item_type?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "homework_items_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_items_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homeworks"
            referencedColumns: ["id"]
          },
        ]
      }
      homeworks: {
        Row: {
          archived: boolean
          coach_id: string
          created_at: string
          due_at: string | null
          due_timezone: string
          id: string
          instructions: string
          is_draft: boolean
          last_reminded_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          coach_id: string
          created_at?: string
          due_at?: string | null
          due_timezone?: string
          id?: string
          instructions?: string
          is_draft?: boolean
          last_reminded_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          coach_id?: string
          created_at?: string
          due_at?: string | null
          due_timezone?: string
          id?: string
          instructions?: string
          is_draft?: boolean
          last_reminded_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homeworks_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          invited_by: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          chapter_id: string | null
          coach_id: string
          ended_at: string | null
          id: string
          sharing: boolean
          started_at: string
          state: NonNullable<Json>
          status: string
          student_control: boolean
          student_id: string
          study_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          coach_id: string
          ended_at?: string | null
          id?: string
          sharing?: boolean
          started_at?: string
          state?: NonNullable<Json>
          status?: string
          student_control?: boolean
          student_id: string
          study_id?: string | null
          updated_at?: string
        }
        Update: {
          chapter_id?: string | null
          coach_id?: string
          ended_at?: string | null
          id?: string
          sharing?: boolean
          started_at?: string
          state?: NonNullable<Json>
          status?: string
          student_control?: boolean
          student_id?: string
          study_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_study_id_fkey"
            columns: ["study_id"]
            isOneToOne: false
            referencedRelation: "studies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          fide_id: string | null
          full_name: string | null
          id: string
          is_demo: boolean
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fide_id?: string | null
          full_name?: string | null
          id: string
          is_demo?: boolean
          role?: string
        }
        Update: {
          created_at?: string
          fide_id?: string | null
          full_name?: string | null
          id?: string
          is_demo?: boolean
          role?: string
        }
        Relationships: []
      }
      session_notes: {
        Row: {
          body: string
          coach_id: string
          id: string
          student_id: string | null
          study_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          coach_id: string
          id?: string
          student_id?: string | null
          study_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          coach_id?: string
          id?: string
          student_id?: string | null
          study_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_notes_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_study_id_fkey"
            columns: ["study_id"]
            isOneToOne: false
            referencedRelation: "studies"
            referencedColumns: ["id"]
          },
        ]
      }
      studies: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          kind: string
          lesson_student_id: string | null
          owner_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          kind?: string
          lesson_student_id?: string | null
          owner_id: string
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          kind?: string
          lesson_student_id?: string | null
          owner_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "studies_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studies_lesson_student_id_fkey"
            columns: ["lesson_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studies_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_read_chapter: { Args: { p_chapter: string }; Returns: boolean }
      comment_parent_in_chapter: {
        Args: { p_chapter: string; p_parent: string }
        Returns: boolean
      }
      finish_homework: { Args: { p_homework_id: string }; Returns: Json }
      get_homework_chapter_for_student: {
        Args: { p_homework_id: string; p_item_id: string }
        Returns: {
          chapter_id: string
          chapter_title: string
          orientation: string
          pgn: string
          study_id: string
          study_title: string
        }[]
      }
      get_student_exercise_hint: {
        Args: { p_homework_id: string; p_item_id: string }
        Returns: string
      }
      get_student_exercise_start_moves: {
        Args: { p_homework_id: string }
        Returns: Json
      }
      give_up_exercise: {
        Args: { p_homework_id: string; p_item_id: string }
        Returns: Json
      }
      invite_email_has_account: { Args: { p_email: string }; Returns: boolean }
      is_assigned: { Args: { p_study: string }; Returns: boolean }
      is_coach: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_demo: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_homework_assigned: {
        Args: { p_homework_id: string }
        Returns: boolean
      }
      is_homework_owner: { Args: { p_homework_id: string }; Returns: boolean }
      is_homework_student: { Args: { p_student_id: string }; Returns: boolean }
      is_live_participant: { Args: { p_topic: string }; Returns: boolean }
      is_student_comment_thread: {
        Args: { p_comment: string }
        Returns: boolean
      }
      list_coach_homework_students: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          id: string
        }[]
      }
      mark_chapter_reviewed: {
        Args: { p_homework_id: string; p_item_id: string }
        Returns: Json
      }
      mark_homework_reviewed: {
        Args: {
          p_feedback: string
          p_homework_id: string
          p_student_id: string
        }
        Returns: Json
      }
      mark_study_viewed: { Args: { p_study: string }; Returns: undefined }
      record_homework_reminder: {
        Args: { p_homework_id: string; p_student_id?: string | null }
        Returns: Json
      }
      record_homework_visible_time: {
        Args: { p_homework_id: string; p_item_id: string; p_seconds: number }
        Returns: Json
      }
      request_exercise_hint: {
        Args: { p_homework_id: string; p_item_id: string }
        Returns: Json
      }
      save_coach_homework: {
        Args: {
          p_assign: boolean
          p_confirm_remove_attempted?: boolean
          p_due_at: string | null
          p_due_timezone: string
          p_homework_id: string | null
          p_instructions: string
          p_item_specs: Json
          p_student_ids: string[]
          p_title: string
        }
        Returns: Json
      }
      set_study_assignments: {
        Args: { p_student_ids: string[]; p_study: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      submit_exercise_move: {
        Args: { p_homework_id: string; p_item_id: string; p_move: string }
        Returns: Json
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
