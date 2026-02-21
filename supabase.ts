import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jyouzpkuxorvxjlhtllu.supabase.co';
const supabaseAnonKey = 'sb_publishable_pHJ2BHzVkqHA0oe6Mz7N0A_VbGnjmF1';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
