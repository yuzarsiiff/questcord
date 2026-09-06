'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Sidebar from '@/components/dashboard/Sidebar';
import { RotateCw, Lock, ShieldAlert, ExternalLink, ChevronDown } from 'lucide-react';
import Link from 'next/link';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { guildId } = useParams() as { guildId: string };
  const { data: session, status } = useSession();

  const [guild, setGuild] = useState<any>(null);
  const [questsCount, setQuestsCount] = useState(0);
  const [shopCount, setShopCount] = useState(0);
  const [ticketsCount, setTicketsCount] = useState(0); // <--- YENİ EKLENDİ
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  const checkAuthAndFetchBasicData = async () => {
    if (!session?.user) return;
    try {
      // Sekme değiştirip geri gelindiğinde ekranı karartma, veriyi arkadan sessizce güncelle!
      if (!guild) {
        setLoading(true);
      }
      
      const guildRes = await api.get(`/guilds/${guildId}`);
      
      if (!guildRes.data.success) {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setGuild(guildRes.data.guild);
      setAuthorized(true);

      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;

      // Yan menüdeki rozetler (sayılar) için adetleri çekelim (Quests, Shop, Tickets)
      const [questsRes, shopRes, ticketsRes] = await Promise.all([
        api.get(`/guilds/${guildId}/quests`).catch(() => ({ data: { success: false, data: [] } })),
        api.get(`/guilds/${guildId}/shop`).catch(() => ({ data: { success: false, data: [] } })),
        api.get(`/guilds/${guildId}/tickets?adminId=${adminId}`).catch(() => ({ data: { success: false, data: [] } }))
      ]);

      if (questsRes.data.success) setQuestsCount(questsRes.data.data.length);
      if (shopRes.data.success) setShopCount(shopRes.data.data.length);
      if (ticketsRes.data.success) setTicketsCount(ticketsRes.data.data.length); // <--- YENİ EKLENDİ

    } catch (err) {
      console.error('Yetki hatası:', err);
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  };

  // Sinyal geldiği an veritabanını beklemeden sayıyı yerel olarak güncelleyen dinleyiciler
  useEffect(() => {
    const handleQuestUpdate = (e: any) => {
      if (e.detail === 'increase') setQuestsCount(prev => prev + 1);
      if (e.detail === 'decrease') setQuestsCount(prev => Math.max(0, prev - 1));
    };

    const handleShopUpdate = (e: any) => {
      if (e.detail === 'increase') setShopCount(prev => prev + 1);
      if (e.detail === 'decrease') setShopCount(prev => Math.max(0, prev - 1));
    };

    const handleUpdateSidebar = () => {
      checkAuthAndFetchBasicData();
    };

    window.addEventListener('questUpdate', handleQuestUpdate);
    window.addEventListener('shopUpdate', handleShopUpdate);
    window.addEventListener('updateSidebar', handleUpdateSidebar);

    return () => {
      window.removeEventListener('questUpdate', handleQuestUpdate);
      window.removeEventListener('shopUpdate', handleShopUpdate);
      window.removeEventListener('updateSidebar', handleUpdateSidebar);
    };
  }, []);

  useEffect(() => {
    if (status === 'authenticated' && guildId) {
      checkAuthAndFetchBasicData();
    } else if (status === 'unauthenticated') {
      setLoading(false);
      setAuthorized(false);
    }
  }, [guildId, status, session]);

  // Yükleme Ekranı
  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-slate-400">
        <RotateCw className="w-8 h-8 animate-spin text-emerald-400 mr-3" />
        Güvenlik doğrulaması yapılıyor...
      </div>
    );
  }

  // Oturum Açılmamışsa
  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-white">
        <div className="p-8 bg-[#0e121b] border border-red-500/30 rounded-2xl text-center space-y-4 max-w-md shadow-2xl">
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-xl flex items-center justify-center mx-auto border border-red-500/20">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-white">Oturum Gerekli</h1>
          <a href="/login" className="inline-block px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-xl transition">
            Giriş Yap
          </a>
        </div>
      </div>
    );
  }

  // Yetki Yoksa
  if (authorized === false) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-white">
        <div className="p-8 bg-[#0e121b] border border-red-500/30 rounded-2xl text-center space-y-4 max-w-md shadow-2xl">
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-xl flex items-center justify-center mx-auto border border-red-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-red-400">Erişim Engellendi</h1>
          <Link href="/dashboard" className="inline-block px-5 py-2.5 bg-[#141a27] hover:bg-[#1c2333] border border-[#1e273a] text-xs font-bold rounded-xl transition text-white">
            ← Sunucularıma Geri Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-200 flex font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* SIDEBAR */}
      <Sidebar 
        guildId={guildId} 
        guild={guild} 
        questsCount={questsCount} 
        shopCount={shopCount} 
        ticketsCount={ticketsCount}
        onRefresh={checkAuthAndFetchBasicData} 
      />

      <main className="flex-1 ml-72 flex flex-col min-h-screen">
        
        {/* SABİT ÜST HEADER */}
        <header className="h-16 border-b border-[#1c2333] px-8 flex items-center justify-between bg-[#0b0e14]/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
            <a href="#" className="hover:text-white flex items-center gap-1">
              Documentation <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-[#141a27] cursor-pointer transition">
              <img 
                src={(session?.user as any)?.image || "https://cdn.discordapp.com/embed/avatars/1.png"} 
                alt="Avatar" 
                className="w-7 h-7 rounded-full border border-slate-700" 
              />
              <span className="text-xs font-bold text-white">{session?.user?.name || 'Yönetici'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </div>
          </div>
        </header>

        {/* ALT SAYFA İÇERİĞİ */}
        <div className="p-8 max-w-6xl w-full mx-auto space-y-8">
          {children}
        </div>
        
      </main>
    </div>
  );
}