import { NextResponse } from 'next/server';
import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { createSession } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const originHeader = request.headers.get('origin') || '';
    let rpID = 'localhost';
    let origin = 'http://localhost:3000';
    if (originHeader) {
      origin = originHeader;
      try { rpID = new URL(originHeader).hostname; } catch(e) {}
    } else {
      const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost';
      rpID = host.split(':')[0];
      origin = `http://${host}`;
    }

    const body = await request.json();
    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    const expectedChallenge = cookieStore.get('webauthn_challenge')?.value;

    if (!userId || !expectedChallenge) return NextResponse.json({ message: 'Invalid session' }, { status: 400 });

    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified && verification.registrationInfo) {
      const { credential } = verification.registrationInfo;
      
      await supabase.from('webauthn_credenciales').insert({
        usuario_id: userId,
        credential_id: credential.id,
        public_key: '\\x' + Buffer.from(credential.publicKey).toString('hex'),
        counter: credential.counter
      });

      cookieStore.delete('webauthn_challenge');
      
      // Get role and create session
      const { data: user } = await supabase.from('usuarios').select('rol_id, roles(nombre)').eq('id', userId).single();
      const rolNombre = (user?.roles as any)?.nombre || 'Desconocido';
      await createSession(userId, user?.rol_id, rolNombre);

      return NextResponse.json({ verified: true });
    }

    return NextResponse.json({ verified: false }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
