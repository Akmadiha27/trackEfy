import { createClient } from '@supabase/supabase-js'
import { Database } from '../types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Auth helpers
export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`
    }
  })
  return { data, error }
}

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })
  return { data, error }
}

export const signUpWithEmail = async (email: string, password: string, userData: {
  full_name: string
  is_campus_lead: boolean
  campus_name?: string
  phone?: string
}) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: userData
    }
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// Storage helpers
export const uploadFile = async (bucket: string, path: string, file: File) => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file)
  
  if (error) return { data: null, error }
  
  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(path)
  
  return { data: urlData.publicUrl, error: null }
}

export const deleteFile = async (bucket: string, path: string) => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .remove([path])
  return { data, error }
}

// Real-time subscriptions
export const subscribeToIdeaVotes = (ideaId: string, callback: (payload: any) => void) => {
  return supabase
    .channel(`idea-votes-${ideaId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'votes',
      filter: `idea_id=eq.${ideaId}`
    }, callback)
    .subscribe()
}

export const subscribeToIdeaFeedback = (ideaId: string, callback: (payload: any) => void) => {
  return supabase
    .channel(`idea-feedback-${ideaId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'feedback',
      filter: `idea_id=eq.${ideaId}`
    }, callback)
    .subscribe()
}
