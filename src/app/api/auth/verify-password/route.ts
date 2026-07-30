import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { carnet, password } = await request.json();

    if (!carnet || !password) {
      return NextResponse.json({ message: 'Carnet y contraseña requeridos' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('usuarios')
      .select('id, password_hash')
      .eq('carnet', carnet)
      .single();

    if (error || !data) {
      return NextResponse.json({ message: 'Usuario no encontrado' }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(password, data.password_hash);

    if (!isMatch) {
      return NextResponse.json({ message: 'Contraseña incorrecta' }, { status: 401 });
    }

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
