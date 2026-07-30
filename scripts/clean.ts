import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function main() {
  const { data, error } = await supabase.from('webauthn_credenciales').delete().not('id', 'is', null);
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('CREDENCIALES BORRADAS REALMENTE');
  }
}

main().catch(console.error);
