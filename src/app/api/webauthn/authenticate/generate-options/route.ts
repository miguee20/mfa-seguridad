import { NextResponse } from 'next/server';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    if (!userId) return NextResponse.json({ message: 'No userId' }, { status: 401 });

    const { data: creds } = await supabase.from('webauthn_credenciales').select('credential_id').eq('usuario_id', userId);

    const allowCredentials = creds?.map(c => ({
      id: Buffer.from(c.credential_id, 'base64url'),
      type: 'public-key' as const,
    })) || [];

    const options = await generateAuthenticationOptions({
      rpID: process.env.NEXT_PUBLIC_RP_ID || 'localhost',
      allowCredentials,
      userVerification: 'preferred',
    });

    cookieStore.set('webauthn_challenge', options.challenge, { 
      httpOnly: true, 
      secure: process.env.NODE_ENV === 'production',
      path: '/'
    });

    return NextResponse.json(options);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
