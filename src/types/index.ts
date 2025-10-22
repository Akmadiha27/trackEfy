// Database types for Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          is_campus_lead: boolean
          campus_name: string | null
          phone: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          is_campus_lead?: boolean
          campus_name?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          is_campus_lead?: boolean
          campus_name?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      ideas: {
        Row: {
          id: string
          title: string
          tagline: string
          description: string
          tags: string[]
          market_industry: string
          status: 'draft' | 'submitted' | 'incubate' | 'rejected' | 'archived'
          uploader_id: string
          media_urls: string[]
          created_at: string
          updated_at: string
          ai_summary: string | null
          ai_recommendations: string | null
        }
        Insert: {
          id?: string
          title: string
          tagline: string
          description: string
          tags: string[]
          market_industry: string
          status?: 'draft' | 'submitted' | 'incubate' | 'rejected' | 'archived'
          uploader_id: string
          media_urls?: string[]
          created_at?: string
          updated_at?: string
          ai_summary?: string | null
          ai_recommendations?: string | null
        }
        Update: {
          id?: string
          title?: string
          tagline?: string
          description?: string
          tags?: string[]
          market_industry?: string
          status?: 'draft' | 'submitted' | 'incubate' | 'rejected' | 'archived'
          uploader_id?: string
          media_urls?: string[]
          created_at?: string
          updated_at?: string
          ai_summary?: string | null
          ai_recommendations?: string | null
        }
      }
      mcqs: {
        Row: {
          id: string
          idea_id: string
          question: string
          options: string[]
          correct_answer: number
          category: 'market' | 'competition' | 'viability' | 'target_customer' | 'price_sensitivity'
          created_at: string
        }
        Insert: {
          id?: string
          idea_id: string
          question: string
          options: string[]
          correct_answer: number
          category: 'market' | 'competition' | 'viability' | 'target_customer' | 'price_sensitivity'
          created_at?: string
        }
        Update: {
          id?: string
          idea_id?: string
          question?: string
          options?: string[]
          correct_answer?: number
          category?: 'market' | 'competition' | 'viability' | 'target_customer' | 'price_sensitivity'
          created_at?: string
        }
      }
      feedback: {
        Row: {
          id: string
          idea_id: string
          validator_id: string
          mcq_answers: Record<string, number>
          text_opinion: string
          vote_type: 'upvote' | 'downvote' | 'maybe'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          idea_id: string
          validator_id: string
          mcq_answers: Record<string, number>
          text_opinion: string
          vote_type: 'upvote' | 'downvote' | 'maybe'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          idea_id?: string
          validator_id?: string
          mcq_answers?: Record<string, number>
          text_opinion?: string
          vote_type?: 'upvote' | 'downvote' | 'maybe'
          created_at?: string
          updated_at?: string
        }
      }
      votes: {
        Row: {
          id: string
          idea_id: string
          user_id: string
          vote_type: 'upvote' | 'downvote' | 'maybe'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          idea_id: string
          user_id: string
          vote_type: 'upvote' | 'downvote' | 'maybe'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          idea_id?: string
          user_id?: string
          vote_type?: 'upvote' | 'downvote' | 'maybe'
          created_at?: string
          updated_at?: string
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

// Application types
export type User = Database['public']['Tables']['users']['Row']
export type Idea = Database['public']['Tables']['ideas']['Row']
export type MCQ = Database['public']['Tables']['mcqs']['Row']
export type Feedback = Database['public']['Tables']['feedback']['Row']
export type Vote = Database['public']['Tables']['votes']['Row']

export type VoteType = 'upvote' | 'downvote' | 'maybe'
export type IdeaStatus = 'draft' | 'submitted' | 'incubate' | 'rejected' | 'archived'
export type MCQCategory = 'market' | 'competition' | 'viability' | 'target_customer' | 'price_sensitivity'

// Extended types with relations
export interface IdeaWithDetails extends Idea {
  uploader: User
  mcqs: MCQ[]
  feedback: FeedbackWithUser[]
  votes: Vote[]
  vote_counts: {
    upvote: number
    downvote: number
    maybe: number
  }
}

export interface FeedbackWithUser extends Feedback {
  validator: User
}

// Form types
export interface IdeaFormData {
  title: string
  tagline: string
  description: string
  tags: string[]
  market_industry: string
  media_files?: File[]
}

export interface FeedbackFormData {
  mcq_answers: Record<string, number>
  text_opinion: string
  vote_type: VoteType
}

export interface UserProfileFormData {
  full_name: string
  is_campus_lead: boolean
  campus_name?: string
  phone?: string
}

// Analytics types
export interface VoteAnalytics {
  total_votes: number
  upvote_percentage: number
  downvote_percentage: number
  maybe_percentage: number
  vote_summary: {
    upvote: string[]
    downvote: string[]
    maybe: string[]
  }
}

// API response types
export interface ApiResponse<T> {
  data: T | null
  error: string | null
  success: boolean
}

// Gemini AI types
export interface MCQGenerationRequest {
  idea_title: string
  idea_description: string
  idea_tags: string[]
  market_industry: string
}

export interface MCQGenerationResponse {
  mcqs: Array<{
    question: string
    options: string[]
    correct_answer: number
    category: MCQCategory
  }>
}

export interface SummaryRequest {
  idea_title: string
  idea_description: string
  feedback_texts: string[]
  vote_type: VoteType
}

export interface SummaryResponse {
  summary: string
  key_points: string[]
}

export interface AnalysisRequest {
  idea: Idea
  feedback: Feedback[]
  vote_counts: { upvote: number; downvote: number; maybe: number }
}

export interface AnalysisResponse {
  summary: string
  recommendations: string[]
  strengths: string[]
  weaknesses: string[]
  next_steps: string[]
}
