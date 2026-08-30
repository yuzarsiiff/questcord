'use client';

import { useSession, signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Sparkles, ArrowRight, LogIn, LogOut } from 'lucide-react';

export default function HomePage() {
  const { data: session, status } = useSession();

  return (
    <div className="min-h-screen bg-[#0b0e14] text-white flex flex-col justify-center items-center p-6 text-center">
      <div className="max-w-2xl space-y-6">
        
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
          <Sparkles className="w-4 h-4" /> Yeni Nesil Görev & Ekonomi Platformu
        </div>

        <h1 className="text-5xl md:text-6xl font-black tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
          QuestCord Dashboard
        </h1>

        <p className="text-slate-400 text-base md:text-lg">
          Discord sunucunuzun rollerini, görevlerini ve mağazasını tek bir yerden yönetin.
        </p>

        <div className="pt-4 flex items-center justify-center gap-4">
          {status === 'loading' ? (
            <div className="text-slate-500 text-sm">Oturum kontrol ediliyor...</div>
          ) : session ? (
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <Link 
                href="/dashboard" 
                className="flex items-center gap-2 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-2xl shadow-xl shadow-emerald-500/20 transition duration-200"
              >
                Yönetim Masasına Geç <ArrowRight className="w-4 h-4" />
              </Link>
              <button 
                onClick={() => signOut()}
                className="flex items-center gap-2 px-5 py-3.5 bg-[#141a27] hover:bg-[#1c2333] border border-[#1e273a] text-slate-400 hover:text-white text-sm font-semibold rounded-2xl transition"
              >
                <LogOut className="w-4 h-4" /> Çıkış ({session.user?.name})
              </button>
            </div>
          ) : (
            <button 
              onClick={() => signIn('discord')}
              className="flex items-center gap-2 px-6 py-3.5 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-2xl shadow-xl shadow-[#5865F2]/25 transition duration-200"
            >
              <LogIn className="w-5 h-5" /> Discord ile Giriş Yap
            </button>
          )}
        </div>

      </div>
    </div>
  );
}