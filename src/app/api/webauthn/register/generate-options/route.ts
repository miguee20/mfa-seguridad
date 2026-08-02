import { NextResponse } from 'next/server';
import { generateRegistrationOptions } from '@simplewebauthn/server';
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

    const { data: user } = await supabase.from('usuarios').select('email').eq('id', userId).single();

    const options = await generateRegistrationOptions({
      rpName: 'MFA Demo',
      rpID: rpID,
      userID: new TextEncoder().encode(userId),
      userName: user?.email || 'user@demo.com',
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'discouraged',
        userVerification: 'preferred',
        authenticatorAttachment: 'platform',
      },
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
