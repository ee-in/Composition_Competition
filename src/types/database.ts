export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      competitions: {
        Row: {
          id: string
          created_at: string
          name: string
          description: string | null
          owner_id: string
        }
        Insert: {
          id?: string
          created_at?: string
          name: string
          description?: string | null
          owner_id: string
        }
        Update: {
          id?: string
          created_at?: string
          name?: string
          description?: string | null
          owner_id?: string
        }
      }
      profiles: {
        Row: {
          id: string
          updated_at: string | null
          username: string | null
          full_name: string | null
          avatar_url: string | null
        }
        Insert: {
          id: string
          updated_at?: string | null
          username?: string | null
          full_name?: string | null
          avatar_url?: string | null
        }
        Update: {
          id?: string
          updated_at?: string | null
          username?: string | null
          full_name?: string | null
          avatar_url?: string | null
        }
      }
      rounds: {
        Row: {
          id: string
          created_at: string
          competition_id: string
          name: string
          start_date: string
          end_date: string
        }
        Insert: {
          id?: string
          created_at?: string
          competition_id: string
          name: string
          start_date: string
          end_date: string
        }
        Update: {
          id?: string
          created_at?: string
          competition_id?: string
          name?: string
          start_date?: string
          end_date?: string
        }
      }
      submissions: {
        Row: {
          id: string
          created_at: string
          competition_id: string
          user_id: string
          song_title: string
          artist_name: string
          file_url: string
        }
        Insert: {
          id?: string
          created_at?: string
          competition_id: string
          user_id: string
          song_title: string
          artist_name: string
          file_url: string
        }
        Update: {
          id?: string
          created_at?: string
          competition_id?: string
          user_id?: string
          song_title?: string
          artist_name?: string
          file_url?: string
        }
      }
      votes: {
        Row: {
          id: string
          created_at: string
          round_id: string
          submission_id: string
          user_id: string
        }
        Insert: {
          id?: string
          created_at?: string
          round_id: string
          submission_id: string
          user_id: string
        }
        Update: {
          id?: string
          created_at?: string
          round_id?: string
          submission_id?: string
          user_id?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Competition = Database['public']['Tables']['competitions']['Row']
export type Round = Database['public']['Tables']['rounds']['Row']
export type Submission = Database['public']['Tables']['submissions']['Row']