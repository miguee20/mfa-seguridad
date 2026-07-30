import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("Faltan credenciales de Supabase");
}

// Cliente con service_role (ignora RLS), usar solo en servidor
export const supabase = createClient(supabaseUrl, supabaseServiceKey);
