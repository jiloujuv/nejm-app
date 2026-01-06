
import { createClient } from '@supabase/supabase-js';

// Access environment variables. In Vite, we use import.meta.env.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Helper to determine if we have a real configuration
export const isSupabaseConfigured =
  supabaseUrl !== '' &&
  supabaseUrl !== 'https://your-project.supabase.co' &&
  supabaseAnonKey !== '' &&
  supabaseAnonKey !== 'your-anon-key';

// Initialize client (even with empty strings to avoid breaking imports, 
// though services will check isSupabaseConfigured)
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'placeholder'
);

if (!isSupabaseConfigured) {
  console.warn("Najm System: Supabase is not configured. Switching to LocalStorage Demo Mode.");
}
