'use client';

import React, { useEffect, useState } from 'react';
import { useSession, signIn } from 'next-auth/react';
import Link from 'next/link';
import axios from 'axios';
import { ShieldCheck, ArrowRight, RotateCw, LogIn, AlertCircle } from 'lucide-react';

interface GuildCard {
  id: string;
  name: string;
  icon: string;
  hasBot: boolean;
}

export default function SelectGuildPage() {
  const { data: session, status } = useSession();
  const [guilds, setGuilds] = useState<GuildCard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGuilds = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/guilds');
      if (res.data.success) {
        setGuilds(res.data.guilds);
      }
    } catch (err) {
      console.error('Sunucu çekme hatası:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchGuilds();
    } else if (status === 'unauthenticated') {
      setLoading(false);
    }
  }, [session, status]);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-slate-400">
        <RotateCw className="w-8 h-8 animate-spin text-emerald-400 mr-3" />
        Yetkili sunucularınız taranıyor...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#0b0e14] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-amber-400" />
        <h2 className="text-2xl font-bold">Oturum Açmanız Gerekiyor</h2>
        <p className="text-slate-400 text-sm max-w-md">Sunucularınızı yönetebilmek için yetkili Discord hesabınızla oturum açmalısınız.</p>
        <button 
          onClick={() => signIn('discord')}
          className="px-6 py-3 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-2xl flex items-center gap-2 transition"
        >
          <LogIn className="w-4 h-4" /> Discord ile Giriş Yap
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100 font-sans p-6 md:p-12 flex flex-col justify-between">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        
        {/* Başlık */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1c2333] pb-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">YÖNETİM MASASI</span>
            <h1 className="text-3xl font-black text-white tracking-tight mt-1">Sunucu Seçimi</h1>
            <p className="text-slate-400 text-xs mt-0.5">Yönetici yetkisine sahip olduğunuz ve QuestCord'un aktif olduğu sunucular.</p>
          </div>
          <button 
            onClick={fetchGuilds}
            className="flex items-center gap-2 px-3 py-2 bg-[#141a27] hover:bg-[#1a2234] border border-[#1e273a] text-xs font-semibold rounded-xl text-slate-300 transition w-fit"
          >
            <RotateCw className="w-3.5 h-3.5" /> Yenile
          </button>
        </div>

        {/* Sunucu Listesi */}
        {guilds.length === 0 ? (
          <div className="p-12 text-center bg-[#0e121b] rounded-2xl border border-dashed border-[#1c2333] text-slate-400 space-y-3">
            <ShieldCheck className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">Yönetici olduğunuz ve botun ekli olduğu uygun sunucu bulunamadı.</p>
            <p className="text-xs text-slate-500">Botu sunucunuza eklediğinizden ve sunucuda Yönetici yetkiniz olduğundan emin olun.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guilds.map((guild) => (
              <div 
                key={guild.id} 
                className="flex items-center justify-between p-4 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition group"
              >
                <div className="flex items-center gap-3.5 overflow-hidden">
                  <img 
                    src={guild.icon} 
                    alt={guild.name} 
                    className="w-12 h-12 rounded-xl object-cover border border-[#1e273a] shrink-0"
                  />
                  <div className="truncate">
                    <h3 className="font-bold text-white text-sm group-hover:text-emerald-400 transition truncate">{guild.name}</h3>
                    <span className="text-[10px] text-emerald-400/90 font-semibold flex items-center gap-1 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Bot Aktif
                    </span>
                  </div>
                </div>

                <Link 
                  href={`/dashboard/${guild.id}`}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-500/20 shrink-0"
                >
                  Yönet <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}