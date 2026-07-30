import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/session';
import { ShieldCheck, LogOut } from 'lucide-react';
import Link from 'next/link';

export default async function Dashboard() {
  const cookieStore = await cookies();
  const session = cookieStore.get('session')?.value;
  const payload = await verifySession(session);

  if (!payload) {
    redirect('/');
  }

  const role = payload.rolNombre as string;

  return (
    <main className="min-h-screen bg-[var(--color-navy-900)] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      
      {/* Subtle background glow to match the login screen aesthetic */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[var(--color-secure-emerald)]/5 rounded-full blur-[150px] pointer-events-none"></div>

      <div className="z-10 w-full max-w-lg p-10 md:p-14 bg-[var(--color-clean-white)] rounded-3xl shadow-2xl flex flex-col items-center">
        
        {/* Emerald Success Icon */}
        <div className="w-20 h-20 bg-[var(--color-secure-emerald)] rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/20 relative">
          <div className="absolute inset-0 bg-white opacity-20 rounded-2xl animate-pulse"></div>
          <ShieldCheck className="w-10 h-10 text-[var(--color-navy-900)]" />
        </div>
        
        {/* Requirement exact text */}
        <h1 className="text-2xl md:text-3xl font-display font-bold text-[var(--color-navy-900)] mb-10 text-center leading-tight">
          Acceso autorizado — Rol: {role}
        </h1>
        
        {/* Separator line */}
        <div className="w-full h-px bg-gray-200 mb-10"></div>
        
        <Link 
          href="/api/auth/logout" 
          prefetch={false} 
          className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl py-4 font-semibold flex items-center justify-center gap-2 transition-all shadow-sm"
        >
          <LogOut className="w-5 h-5" /> Cerrar sesión
        </Link>
      </div>
    </main>
  );
}
