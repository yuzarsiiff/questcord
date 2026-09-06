'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Crown, 
  Settings, 
  Scroll,   
  ShoppingBag, 
  ChevronDown, 
  RotateCw, 
  ShieldAlert, 
  Shield,
  LifeBuoy 
} from 'lucide-react';

interface SidebarProps {
  guildId: string;
  guild: any;
  questsCount?: number;
  shopCount?: number;
  ticketsCount?: number;
  onRefresh: () => void;
}

export default function Sidebar({ guildId, guild, questsCount = 0, shopCount = 0, ticketsCount = 0, onRefresh }: SidebarProps) {
  const pathname = usePathname(); // Şu anki URL'i almak için

  // Hangi sayfanın aktif olduğunu URL'den anlıyoruz
  const isOverview = pathname === `/dashboard/${guildId}`;
  const isQuests = pathname === `/dashboard/${guildId}/quests`;
  const isShop = pathname === `/dashboard/${guildId}/shop`;
  const isAdmin = pathname === `/dashboard/${guildId}/adminpanel`;
  const isAuditLogs = pathname === `/dashboard/${guildId}/auditlogs`;
  const isSettings = pathname === `/dashboard/${guildId}/settings`;
  const isTickets = pathname === `/dashboard/${guildId}/tickets`;

  return (
    <aside className="w-72 bg-[#0e121b] border-r border-[#1c2333] flex flex-col justify-between p-4 fixed top-0 bottom-0 left-0 z-30">
      <div className="space-y-6">
        
        {/* Logo & Sync */}
        <div className="flex items-center justify-between px-2 pt-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-black font-black text-lg">
              Q
            </div>
            <span className="font-bold text-white tracking-wide text-lg">QuestCord</span>
          </Link>
          <button 
            onClick={onRefresh}
            title="Yenile" 
            className="p-2 text-slate-400 hover:text-white hover:bg-[#161d2d] rounded-xl transition"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Mevcut Sunucu Seçici Kartı */}
        <Link 
          href="/dashboard"
          className="flex items-center justify-between p-2.5 bg-[#141a27] hover:bg-[#1a2234] border border-[#1e273a] rounded-xl transition group"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <img 
              src={guild?.icon || 'https://cdn.discordapp.com/embed/avatars/0.png'} 
              alt="Sunucu" 
              className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0" 
            />
            <div className="text-left truncate">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block">Current server</span>
              <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition truncate block">
                {guild?.name || 'Yükleniyor...'}
              </span>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 group-hover:text-slate-300" />
        </Link>

        {/* Menü Ağacı */}
        <div className="space-y-5 text-xs font-semibold">
          
          {/* MANAGE SERVER */}
          <div className="space-y-1">
            <span className="px-3 text-[10px] tracking-wider text-slate-500 font-bold uppercase block">MANAGE SERVER</span>
            
            <Link 
              href={`/dashboard/${guildId}`}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${
                isOverview 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Overview
            </Link>

            <Link 
              href={`/dashboard/${guildId}/premium`}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl transition text-slate-400 hover:text-white hover:bg-[#141a27]"
            >
              <Crown className="w-4 h-4" /> Premium
            </Link>

            <Link 
              href={`/dashboard/${guildId}/settings`}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${
                isSettings 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <Settings className="w-4 h-4" /> Settings
            </Link>
          </div>

          {/* MODULES */}
          <div className="space-y-1">
            <span className="px-3 text-[10px] tracking-wider text-slate-500 font-bold uppercase block">MODULES</span>

            <Link 
              href={`/dashboard/${guildId}/quests`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                isQuests 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Scroll className="w-4 h-4" /> Quests (Görevler)
              </div>
              <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-bold">{questsCount}</span>
            </Link>

            <Link 
              href={`/dashboard/${guildId}/shop`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                isShop 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" /> Shop
              </div>
              <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-bold">{shopCount}</span>
            </Link>

            {/* Yeni Eklenen Destek (Tickets) Sekmesi */}
            <Link 
              href={`/dashboard/${guildId}/tickets`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                isTickets 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <div className="flex items-center gap-3">
                <LifeBuoy className="w-4 h-4 text-emerald-400" /> Tickets
              </div>
              <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-bold">{ticketsCount}</span>
            </Link>

            <Link 
              href={`/dashboard/${guildId}/adminpanel`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                isAdmin 
                  ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4" /> Admin Paneli
              </div>
              <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-400 rounded font-bold uppercase">YÖNET</span>
            </Link>

            <Link
              href={`/dashboard/${guildId}/auditlogs`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                isAuditLogs
                  ? 'bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4" /> Audit Logs
              </div>
              <span className="px-1.5 py-0.5 text-[9px] bg-blue-500/20 text-blue-400 rounded font-bold uppercase">LOG</span>
            </Link>
          </div>

        </div>
      </div>

      {/* Sidebar Alt Yardım */}
      <div className="p-3 bg-[#141a27]/70 border border-[#1e273a] rounded-xl text-xs space-y-1">
        <span className="text-[11px] font-bold text-slate-400 block">Need help?</span>
        <p className="text-[10px] text-slate-500">Ask the community or open a ticket.</p>
        <a href="#" className="inline-block text-[11px] text-emerald-400 font-bold hover:underline pt-1">
          Support Server ↗
        </a>
      </div>
    </aside>
  );
}