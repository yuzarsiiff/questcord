'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Crown, 
  Settings, 
  Scroll,   
  ShoppingBag, 
  ArrowRight,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const { guildId } = useParams() as { guildId: string };

  return (
    <div className="space-y-8">
      
      {/* Üst Başlık */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#141a27] border border-[#1e273a] rounded-2xl text-emerald-400">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">Overview</h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage QuestCord modules, activity insights, quests and store preferences.
            </p>
          </div>
        </div>
        <div className="px-3 py-1.5 bg-[#141a27] border border-[#1e273a] rounded-xl text-xs font-bold text-slate-400">
          Free plan
        </div>
      </div>

      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">MANAGE SERVER</span>
        <h2 className="text-base font-bold text-white mt-0.5">Server controls</h2>
      </div>

      {/* Grid Kartları */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Kart: Quests */}
        <Link 
          href={`/dashboard/${guildId}/quests`}
          className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition flex flex-col justify-between space-y-6 group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#141a27] border border-[#1e273a] flex items-center justify-center text-indigo-400 group-hover:scale-105 transition">
              <Scroll className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition">Quests Module</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Configure daily & role-based quests for chat, voice, and mini-games.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-white transition">
            Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
          </div>
        </Link>

        {/* Kart: Shop */}
        <Link 
          href={`/dashboard/${guildId}/shop`}
          className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition flex flex-col justify-between space-y-6 group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#141a27] border border-[#1e273a] flex items-center justify-center text-emerald-400 group-hover:scale-105 transition">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition">Shop</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Set up custom shop items, assign purchasable roles and economy perks.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-white transition">
            Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
          </div>
        </Link>

        {/* Kart: Admin Panel */}
        <Link 
          href={`/dashboard/${guildId}/adminpanel`}
          className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition flex flex-col justify-between space-y-6 group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#141a27] border border-[#1e273a] flex items-center justify-center text-yellow-400 group-hover:scale-105 transition">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition">Admin Paneli</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Üyelerin XP/Coinsini yönet, mağazayı düzenle.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-white transition">
            Aç <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
          </div>
        </Link>

        {/* Kart: Premium */}
        <Link 
          href={`/dashboard/${guildId}/premium`}
          className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition flex flex-col justify-between space-y-6 group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#141a27] border border-[#1e273a] flex items-center justify-center text-yellow-500">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Premium Tier</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unlock unlimited quest templates, voice analytics, and custom bot branding.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-yellow-500">
            Upgrade <Crown className="w-3.5 h-3.5 ml-1" />
          </div>
        </Link>

        {/* Kart: Settings */}
        <Link 
          href={`/dashboard/${guildId}/settings`}
          className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition flex flex-col justify-between space-y-6 group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#141a27] border border-[#1e273a] flex items-center justify-center text-slate-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Settings</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Bot language, command prefixes, and logging channel preferences.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-white transition">
            Open <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* Kart: Bot Status */}
        <div className="p-6 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Bot Connection</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Gateway WebSocket connected. Latency: <span className="text-emerald-400 font-bold">24ms</span>.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Synchronized
          </span>
        </div>

      </div>
    </div>
  );
}