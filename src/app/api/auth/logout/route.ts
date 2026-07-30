import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/session';

export async function GET(request: Request) {
  await destroySession();
  const url = new URL('/', request.url);
  return NextResponse.redirect(url);
}
