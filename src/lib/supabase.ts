import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type NexusPublicConfig = {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
};

const env = import.meta.env as Record<string, string | undefined>;
const runtimeConfig = (window as Window & { __NEXUS_PUBLIC_CONFIG__?: NexusPublicConfig }).__NEXUS_PUBLIC_CONFIG__;
const projectUrl = (runtimeConfig?.supabaseUrl || env.VITE_SUPABASE_URL)?.trim();
const publishableKey = (
  runtimeConfig?.supabasePublishableKey ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(projectUrl && publishableKey);
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(projectUrl!, publishableKey!, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: "pkce" }
    })
  : null;
