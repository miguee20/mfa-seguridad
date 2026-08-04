import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { checkRateLimit, recordFailedAttempt, clearFailedAttempts } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const { carnet, password } = await request.json();

    if (!carnet || !password) {
      return NextResponse.json({ message: 'Carnet y contraseña requeridos' }, { status: 400 });
    }

    const { locked, message, data: rateLimitData } = await checkRateLimit(carnet);
    if (locked) {
      return NextResponse.json({ message }, { status: 429 });
    }

    const { data, error } = await supabase
      .from('usuarios')
      .select('id, password_hash')
      .eq('carnet', carnet)
      .single();

    if (error || !data) {
      const result = await recordFailedAttempt(carnet, rateLimitData);
      if (result.locked) {
        return NextResponse.json({ message: 'Cuenta bloqueada temporalmente.' }, { status: 429 });
      } else {
        return NextResponse.json({ message: `Usuario no encontrado. Quedan ${result.attemptsLeft} intentos.` }, { status: 404 });
      }
    }

    const isMatch = await bcrypt.compare(password, data.password_hash);

    if (!isMatch) {
      const result = await recordFailedAttempt(carnet, rateLimitData);
      if (result.locked) {
        return NextResponse.json({ message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos.' }, { status: 429 });
      } else {
        return NextResponse.json({ message: `Contraseña incorrecta. Quedan ${result.attemptsLeft} intentos.` }, { status: 401 });
      }
    }
    
    // Contraseña correcta -> limpiamos intentos fallidos
    await clearFailedAttempts(carnet);

    // Set temporary session for MFA progress
    const cookieStore = await cookies();
    cookieStore.set('mfa_user_id', data.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutos para completar MFA
      path: '/'
    });
    
    cookieStore.set('mfa_step', '2', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60,
      path: '/'
    });

    return NextResponse.json({ success: true, message: 'Contraseña verificada' });
  } catch (error) {
    return NextResponse.json({ message: 'Error interno del servidor' }, { status: 500 });
  }
}
