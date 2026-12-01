import { createClient } from "@supabase/supabase-js";

// Capture only a generic error before the SDK consumes the callback fragment.
const callbackParameters = new URLSearchParams(window.location.hash.slice(1));
const callbackQuery = new URLSearchParams(window.location.search);
export const authCallbackError = callbackParameters.has("error") || callbackParameters.has("error_code") || callbackQuery.has("error") || callbackQuery.has("error_code")
  ? "Sign-in or email confirmation could not be completed. Try signing in again, or request a new email link."
  : null;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase =
  supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null;

export const hasSupabaseConfig = Boolean(supabase);
