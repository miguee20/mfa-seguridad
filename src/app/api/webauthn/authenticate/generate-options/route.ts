import { NextResponse } from 'next/server';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  try {
    const origin = request.headers.get('origin') || '';
    let rpID = 'localhost';
    if (origin) {
      try { rpID = new URL(origin).hostname; } catch(e) {}
    } else {
      const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost';
      rpID = host.split(':')[0];
    }

    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    if (!userId) return NextResponse.json({ message: 'No userId' }, { status: 401 });

    const { data: creds } = await supabase.from('webauthn_credenciales').select('credential_id').eq('usuario_id', userId);

    const allowCredentials = creds?.map(c => ({
      id: c.credential_id,
      type: 'public-key' as const,
    })) || [];

    const options = await generateAuthenticationOptions({
      rpID: rpID,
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
