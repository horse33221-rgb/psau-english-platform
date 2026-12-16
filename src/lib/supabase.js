import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zjlignhzzjtrdrolcsto.supabase.co';
const supabaseKey = 'sb_publishable_hwaeki-euZ0UxP27_2BOJQ_xKEqR4hi';

export const supabase = createClient(supabaseUrl, supabaseKey);
