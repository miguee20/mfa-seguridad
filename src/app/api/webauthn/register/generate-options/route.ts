import { NextResponse } from 'next/server';
import { generateRegistrationOptions } from '@simplewebauthn/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    if (!userId) return NextResponse.json({ message: 'No userId' }, { status: 401 });

    const { data: user } = await supabase.from('usuarios').select('email').eq('id', userId).single();

    const options = await generateRegistrationOptions({
      rpName: process.env.NEXT_PUBLIC_RP_NAME || 'MFA Demo',
      rpID: process.env.NEXT_PUBLIC_RP_ID || 'localhost',
      userID: new TextEncoder().encode(userId),
      userName: user?.email || 'user@demo.com',
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'preferred',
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
