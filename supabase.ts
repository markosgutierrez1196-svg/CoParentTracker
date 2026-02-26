import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

// Fallback to empty strings to prevent 'undefined' crashes
const supabaseUrl = 'https://jyouzpkuxorvxjlhtllu.supabase.co';
const supabaseAnonKey ='sb_publishable_pHJ2BHzVkqHA0oe6Mz7N0A_VbGnjmF1';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase credentials missing! Check your .env file.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
