import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/session';
import { ShieldCheck, LogOut, UserCircle } from 'lucide-react';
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
    <main className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-green-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[120px] pointer-events-none" />
      
      <div className="z-10 w-full max-w-lg p-8 rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]">
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-tr from-green-400 to-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/30">
            <ShieldCheck className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight text-center">Acceso Autorizado</h1>
        </div>

        <div className="bg-black/30 rounded-2xl p-6 border border-white/10 mb-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/5 rounded-xl">
              <UserCircle className="w-8 h-8 text-gray-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Rol asignado</p>
              <p className="text-2xl font-semibold text-white">{role}</p>
            </div>
          </div>
        </div>

        <Link href="/api/auth/logout" prefetch={false} className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-all">
          <LogOut className="w-5 h-5" /> Cerrar sesión
        </Link>
      </div>
    </main>
  );
}
