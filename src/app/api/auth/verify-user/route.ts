import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { checkRateLimit, recordFailedAttempt, clearFailedAttempts } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const { carnet } = await request.json();

    if (!carnet) {
      return NextResponse.json({ message: 'Carnet requerido' }, { status: 400 });
    }

    const { locked, message, data: rateLimitData } = await checkRateLimit(carnet);
    if (locked) {
      return NextResponse.json({ message }, { status: 429 });
    }

    const { data, error } = await supabase
      .from('usuarios')
      .select('id')
      .eq('carnet', carnet)
      .single();

    if (error || !data) {
      const result = await recordFailedAttempt(carnet, rateLimitData);
      if (result.locked) {
        return NextResponse.json({ message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos.' }, { status: 429 });
      } else {
        return NextResponse.json({ message: `Usuario no encontrado. Quedan ${result.attemptsLeft} intentos.` }, { status: 404 });
      }
    }

    return NextResponse.json({ success: true, message: 'Usuario encontrado' });
  } catch (error) {
    return NextResponse.json({ message: 'Error interno del servidor' }, { status: 500 });
  }
}
