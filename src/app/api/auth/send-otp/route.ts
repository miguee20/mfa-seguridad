import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { transporter } from '@/lib/mail';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get('mfa_user_id')?.value;
    const step = cookieStore.get('mfa_step')?.value;

    if (!userId || step !== '2') {
      return NextResponse.json({ message: 'No autorizado o sesión expirada' }, { status: 401 });
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expira = new Date();
    expira.setMinutes(expira.getMinutes() + 10); // Expires in 10 mins

    // Guardar en DB
    const { error: dbError } = await supabase
      .from('otp_tokens')
      .insert({
        usuario_id: userId,
        codigo: otp,
        fecha_expira: expira.toISOString()
      });

    if (dbError) throw dbError;

    // Obtener email del usuario
    const { data: user } = await supabase
      .from('usuarios')
      .select('email, carnet')
      .eq('id', userId)
      .single();

    if (!user) {
      return NextResponse.json({ message: 'Usuario no encontrado' }, { status: 404 });
    }

    // Enviar email
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@mfa-demo.com',
      to: user.email,
      subject: 'Tu código de seguridad MFA',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Código de Verificación</h2>
          <p>Hola, tu código de un solo uso para iniciar sesión es:</p>
          <h1 style="font-size: 32px; letter-spacing: 5px; color: #8b5cf6;">${otp}</h1>
          <p>Este código expirará en 10 minutos.</p>
        </div>
      `
    });

    return NextResponse.json({ success: true, message: 'OTP enviado' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: 'Error interno del servidor al enviar OTP' }, { status: 500 });
  }
}
