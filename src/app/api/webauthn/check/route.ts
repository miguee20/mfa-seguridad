import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('mfa_user_id')?.value;
  if (!userId) return NextResponse.json({ registered: false });
  
  const { data } = await supabase.from('webauthn_credenciales').select('id').eq('usuario_id', userId).limit(1);
  return NextResponse.json({ registered: data && data.length > 0 });
}
