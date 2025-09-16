export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          created_at: string
          plan_type: 'free' | 'tier1' | 'tier2' | 'tier3'
          slots_used: number
          max_slots: number
          deletes_used_this_month: number
          max_deletes_per_month: number
          last_delete_reset: string
        }
        Insert: {
          id: string
          email: string
          created_at?: string
          plan_type?: 'free' | 'tier1' | 'tier2' | 'tier3'
          slots_used?: number
          max_slots?: number
          deletes_used_this_month?: number
          max_deletes_per_month?: number
          last_delete_reset?: string
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          plan_type?: 'free' | 'tier1' | 'tier2' | 'tier3'
          slots_used?: number
          max_slots?: number
          deletes_used_this_month?: number
          max_deletes_per_month?: number
          last_delete_reset?: string
        }
      }
      audiobooks: {
        Row: {
          id: string
          user_id: string
          title: string
          original_filename: string
          file_type: 'pdf' | 'docx' | 'txt' | 'epub'
          language: string
          audio_url: string
          duration: number
          created_at: string
          last_position: number
          is_processing: boolean
          processing_error?: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          original_filename: string
          file_type: 'pdf' | 'docx' | 'txt' | 'epub'
          language: string
          audio_url?: string
          duration?: number
          created_at?: string
          last_position?: number
          is_processing?: boolean
          processing_error?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          original_filename?: string
          file_type?: 'pdf' | 'docx' | 'txt' | 'epub'
          language?: string
          audio_url?: string
          duration?: number
          created_at?: string
          last_position?: number
          is_processing?: boolean
          processing_error?: string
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
  }
}