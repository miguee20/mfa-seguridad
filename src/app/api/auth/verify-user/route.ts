import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { carnet } = await request.json();

    if (!carnet) {
      return NextResponse.json({ message: 'Carnet requerido' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('usuarios')
      .select('id')
      .eq('carnet', carnet)
      .single();

    if (error || !data) {
      return NextResponse.json({ message: 'Usuario no encontrado' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Usuario encontrado' });
  } catch (error) {
    return NextResponse.json({ message: 'Error interno del servidor' }, { status: 500 });
  }
}
