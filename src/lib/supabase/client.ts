import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;

function isPlaceholderUrl(url: string): boolean {
  return !url || url.includes('your-project-ref.supabase.co');
}

export function isSupabaseRealtimeConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  return (
    !isPlaceholderUrl(url) &&
    Boolean(anonKey) &&
    !anonKey.includes('your-supabase-anon-key')
  );
}

/**
 * Browser-safe Supabase client restricted to Realtime (Presence + Broadcast).
 * Uses NEXT_PUBLIC_SUPABASE_ANON_KEY which has ZERO table access via RLS.
 */
export function getSupabaseRealtimeClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (!isSupabaseRealtimeConfigured()) return null;

  if (!browserClient) {
    browserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      }
    );
  }

  return browserClient;
}
