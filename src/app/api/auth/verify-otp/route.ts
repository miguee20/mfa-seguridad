import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { codigo } = await request.json();
    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    const step = cookieStore.get('mfa_step')?.value;

    if (!userId || step !== '2' || !codigo) {
      return NextResponse.json({ message: 'Solicitud inválida' }, { status: 400 });
    }

    // Buscar OTP válido y no expirado
    const { data: otpRecords, error } = await supabase
      .from('otp_tokens')
      .select('*')
      .eq('usuario_id', userId)
      .eq('codigo', codigo)
      .eq('usado', false)
      .gte('fecha_expira', new Date().toISOString())
      .order('fecha_expira', { ascending: false })
      .limit(1);

    if (error || !otpRecords || otpRecords.length === 0) {
      return NextResponse.json({ message: 'Código incorrecto o expirado' }, { status: 401 });
    }

    // Marcar como usado
    await supabase
      .from('otp_tokens')
      .update({ usado: true })
      .eq('id', otpRecords[0].id);

    // Avanzar step de sesión a 3
    cookieStore.set('mfa_step', '3', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60,
      path: '/'
    });

    return NextResponse.json({ success: true, message: 'OTP verificado' });
  } catch (error) {
    return NextResponse.json({ message: 'Error interno del servidor' }, { status: 500 });
  }
}
