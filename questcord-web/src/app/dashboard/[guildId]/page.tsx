'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import AdminPanel from './AdminPanel';
import AuditLogs from './AuditLogs';
import { 
  LayoutDashboard, 
  Crown, 
  Settings, 
  Scroll,   
  ShoppingBag, 
  ChevronDown, 
  RotateCw, 
  ExternalLink, 
  Plus, 
  Trash2, 
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Shield,
  Lock
} from 'lucide-react';

interface Role {
  id: string;
  name: string;
  color: string;
}

interface GuildData {
  id: string;
  name: string;
  icon: string;
  memberCount: number;
}

interface QuestTemplate {
  _id: string;
  title: string;
  description: string;
  questType: string;
  targetCount: number;
  rewardCoins: number;
  rewardXp: number;
  roleId: string;
}

interface ShopItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  roleId?: string;
}

interface UserProfile {
  _id: string;
  userId: string;
  coins: number;
  xp: number;
  level?: number;
}

export default function VoiceStatsStyleDashboard() {
  const { guildId } = useParams() as { guildId: string };
  const { data: session, status } = useSession();

  const [activeTab, setActiveTab] = useState<'overview' | 'quests' | 'shop' | 'admin' | 'auditlogs' | 'settings'>('overview');
  const [guild, setGuild] = useState<GuildData | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [quests, setQuests] = useState<QuestTemplate[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  // Form State - Görev
  const [newQuest, setNewQuest] = useState({
    title: '',
    description: '',
    questType: 'messages',
    targetCount: 10,
    rewardCoins: 100,
    rewardXp: 50,
    roleId: 'everyone'
  });

  // Form State - Eşya
  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    price: 150,
    roleId: 'none'
  });

  const checkAuthAndFetchData = async () => {
    if (!session?.user) return;
    try {
      setLoading(true);
      const adminId = (session.user as any).id || (session.user as any).sub;

      // 1. Önce kullanıcının bu sunucuda yetkisi var mı kontrol et
      const guildRes = await api.get(`/guilds/${guildId}`);
      
      if (!guildRes.data.success) {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setGuild(guildRes.data.guild);
      setRoles(guildRes.data.roles);
      setAuthorized(true);

      // 2. Yetki onaylandıysa diğer verileri çek
      const [questsRes, shopRes, usersRes] = await Promise.all([
        api.get(`/guilds/${guildId}/quests`),
        api.get(`/guilds/${guildId}/shop`),
        api.get(`/guilds/${guildId}/users`).catch(() => ({ data: { success: false, data: [] } }))
      ]);

      if (questsRes.data.success) setQuests(questsRes.data.data);
      if (shopRes.data.success) setShopItems(shopRes.data.data);
      if (usersRes.data.success) setUsers(usersRes.data.data);

    } catch (err) {
      console.error('Yetki veya veri çekme hatası:', err);
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated' && guildId) {
      checkAuthAndFetchData();
    } else if (status === 'unauthenticated') {
      setLoading(false);
      setAuthorized(false);
    }
  }, [guildId, status, session]);

  const handleAddQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/quests`, { ...newQuest, adminId });
      if (res.data.success) {
        setQuests([...quests, res.data.data]);
        setNewQuest({
          title: '',
          description: '',
          questType: 'messages',
          targetCount: 10,
          rewardCoins: 100,
          rewardXp: 50,
          roleId: 'everyone'
        });
      }
    } catch (err) {
      alert('Görev eklenirken hata oluştu.');
    }
  };

  const handleDeleteQuest = async (templateId: string) => {
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      await api.delete(`/guilds/${guildId}/quests/${templateId}`, { data: { adminId } });
      setQuests(quests.filter(q => q._id !== templateId));
    } catch (err) {
      alert('Görev silinemedi.');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/shop`, { ...newItem, adminId });
      if (res.data.success) {
        setShopItems([...shopItems, res.data.data]);
        setNewItem({ name: '', description: '', price: 150, roleId: 'none' });
      }
    } catch (err) {
      alert('Eşya eklenemedi.');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      await api.delete(`/guilds/${guildId}/shop/${itemId}`, { headers: { 'x-admin-id': adminId } });
      setShopItems(shopItems.filter(i => i._id !== itemId));
    } catch (err) {
      alert('Eşya silinemedi.');
    }
  };

  // Oturum yükleniyor durumu
  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-slate-400">
        <RotateCw className="w-8 h-8 animate-spin text-emerald-400 mr-3" />
        Güvenlik doğrulaması yapılıyor...
      </div>
    );
  }

  // Oturum açılmamışsa
  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-white">
        <div className="p-8 bg-[#0e121b] border border-red-500/30 rounded-2xl text-center space-y-4 max-w-md shadow-2xl">
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-xl flex items-center justify-center mx-auto border border-red-500/20">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-white">Oturum Gerekli</h1>
          <p className="text-xs text-slate-400">Bu sunucu paneline erişebilmek için lütfen giriş yapın.</p>
          <a href="/login" className="inline-block px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-xl transition">
            Giriş Yap
          </a>
        </div>
      </div>
    );
  }

  // Yetkisi yoksa veya sunucu bulunamadıysa (Güvenlik Kilidi)
  if (authorized === false) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center text-white">
        <div className="p-8 bg-[#0e121b] border border-red-500/30 rounded-2xl text-center space-y-4 max-w-md shadow-2xl">
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-xl flex items-center justify-center mx-auto border border-red-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-red-400">Erişim Engellendi</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Bu sunucunun yönetim paneline erişim izniniz yok ya da sunucu bulunamadı.
          </p>
          <Link 
            href="/dashboard" 
            className="inline-block px-5 py-2.5 bg-[#141a27] hover:bg-[#1c2333] border border-[#1e273a] text-xs font-bold rounded-xl transition text-white"
          >
            ← Sunucularıma Geri Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-200 flex font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* SOL SABİT SIDEBAR */}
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
              onClick={checkAuthAndFetchData}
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
                  {guild?.name}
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
              
              <button 
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${
                  activeTab === 'overview' 
                    ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" /> Overview
              </button>

              <Link 
                href={guildId ? `/premium?guildId=${guildId}` : "/premium"} 
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl transition text-slate-400 hover:text-white hover:bg-[#141a27]"
              >
              <Crown className="w-4 h-4" /> Premium
              </Link>

              <button 
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${
                  activeTab === 'settings' 
                    ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <Settings className="w-4 h-4" /> Settings
              </button>
            </div>

            {/* MODULES */}
            <div className="space-y-1">
              <span className="px-3 text-[10px] tracking-wider text-slate-500 font-bold uppercase block">MODULES</span>

              <button 
                onClick={() => setActiveTab('quests')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                  activeTab === 'quests' 
                    ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Scroll className="w-4 h-4" /> Quests (Görevler)
                </div>
                <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-bold">{quests.length}</span>
              </button>

              <button 
                onClick={() => setActiveTab('shop')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                  activeTab === 'shop' 
                    ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-4 h-4" /> Shop
                </div>
                <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-bold">{shopItems.length}</span>
              </button>

              <button 
                onClick={() => setActiveTab('admin')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                  activeTab === 'admin' 
                    ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-4 h-4" /> Admin Paneli
                </div>
                <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-400 rounded font-bold uppercase">YÖNET</span>
              </button>

              <button
                onClick={() => setActiveTab('auditlogs')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition ${
                  activeTab === 'auditlogs'
                    ? 'bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4" /> Audit Logs
                </div>
                <span className="px-1.5 py-0.5 text-[9px] bg-blue-500/20 text-blue-400 rounded font-bold uppercase">LOG</span>
              </button>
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

      {/* SAĞ ANA İÇERİK ALANI */}
      <main className="flex-1 ml-72 flex flex-col min-h-screen">
        
        {/* Üst Header */}
        <header className="h-16 border-b border-[#1c2333] px-8 flex items-center justify-between bg-[#0b0e14]/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
            <a href="#" className="hover:text-white flex items-center gap-1">
              Documentation <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Profil */}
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

        {/* İçerik Gövdesi */}
        <div className="p-8 max-w-6xl w-full mx-auto space-y-8">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Kart: Quests */}
                <div 
                  onClick={() => setActiveTab('quests')}
                  className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition cursor-pointer flex flex-col justify-between space-y-6 group"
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
                </div>

                {/* Kart: Shop & Role Rewards */}
                <div 
                  onClick={() => setActiveTab('shop')}
                  className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition cursor-pointer flex flex-col justify-between space-y-6 group"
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
                </div>

                {/* Kart: Admin Panel */}
                <div 
                  onClick={() => setActiveTab('admin')}
                  className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition cursor-pointer flex flex-col justify-between space-y-6 group"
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
                </div>

                {/* Kart: Premium */}
                <div className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition cursor-pointer flex flex-col justify-between space-y-6 group">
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
                </div>

                {/* Kart: Settings */}
                <div 
                  onClick={() => setActiveTab('settings')}
                  className="p-6 bg-[#0e121b] hover:bg-[#121722] border border-[#1c2333] hover:border-[#2a344d] rounded-2xl transition cursor-pointer flex flex-col justify-between space-y-6 group"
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
                </div>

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
          )}

          {/* TAB 2: GÖREVLER (QUESTS) */}
          {activeTab === 'quests' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">Quest Templates</h2>
                  <p className="text-xs text-slate-400 mt-1">Sunucu üyelerine verilecek görevleri buradan tanımlayın.</p>
                </div>
                <button 
                  onClick={() => setActiveTab('overview')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ← Geri Dön
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-[#0e121b] border border-[#1c2333] p-5 rounded-2xl space-y-4 h-fit">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-400" /> Yeni Görev Tanımla
                  </h3>
                  <form onSubmit={handleAddQuest} className="space-y-3 text-xs">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Görev Türü</label>
                      <select 
                        value={newQuest.questType}
                        onChange={(e) => setNewQuest({...newQuest, questType: e.target.value})}
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="messages">💬 Mesaj Görevi</option>
                        <option value="games">🎲 Oyun Görevi</option>
                        <option value="voice">🎙️ Ses Kanalı Görevi</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Hedef Rol</label>
                      <select 
                        value={newQuest.roleId}
                        onChange={(e) => setNewQuest({...newQuest, roleId: e.target.value})}
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="everyone">@everyone (Tüm Üyeler)</option>
                        {roles.map(r => (
                          <option key={r.id} value={r.id}>@{r.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Başlık</label>
                      <input 
                        type="text" 
                        placeholder="Örn: Hafta Sonu Sohbetçisi"
                        value={newQuest.title}
                        onChange={(e) => setNewQuest({...newQuest, title: e.target.value})}
                        required
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-slate-400 font-semibold block mb-1">Hedef</label>
                        <input 
                          type="number" 
                          value={newQuest.targetCount}
                          onChange={(e) => setNewQuest({...newQuest, targetCount: Number(e.target.value)})}
                          className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 font-semibold block mb-1">Ödül (QC)</label>
                        <input 
                          type="number" 
                          value={newQuest.rewardCoins}
                          onChange={(e) => setNewQuest({...newQuest, rewardCoins: Number(e.target.value)})}
                          className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-yellow-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 font-semibold block mb-1">XP</label>
                        <input 
                          type="number" 
                          value={newQuest.rewardXp}
                          onChange={(e) => setNewQuest({...newQuest, rewardXp: Number(e.target.value)})}
                          className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Açıklama</label>
                      <textarea 
                        rows={2}
                        placeholder="Görev talimatı..."
                        value={newQuest.description}
                        onChange={(e) => setNewQuest({...newQuest, description: e.target.value})}
                        required
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none"
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition shadow-lg shadow-emerald-500/20"
                    >
                      Görevi Kaydet
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 space-y-3">
                  {quests.length === 0 ? (
                    <div className="p-8 text-center bg-[#0e121b] border border-[#1c2333] rounded-2xl text-slate-500 text-xs">
                      Aktif görev şablonu bulunmuyor.
                    </div>
                  ) : (
                    quests.map((q) => (
                      <div key={q._id} className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex items-center justify-between hover:border-[#2a344d] transition">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{q.title}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                              Hedef: {q.targetCount}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{q.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs font-semibold">
                            <span className="text-yellow-400">🪙 +{q.rewardCoins} QC</span>
                            <span className="text-emerald-400">⚡ +{q.rewardXp} XP</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDeleteQuest(q._id)}
                          className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MAĞAZA (SHOP) */}
          {activeTab === 'shop' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">Shop</h2>
                  <p className="text-xs text-slate-400 mt-1">QC coin ile satın alınabilecek eşya ve rolleri düzenleyin.</p>
                </div>
                <button 
                  onClick={() => setActiveTab('overview')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ← Geri Dön
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-[#0e121b] border border-[#1c2333] p-5 rounded-2xl space-y-4 h-fit">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-400" /> Mağazaya Eşya / Rol Ekle
                  </h3>
                  <form onSubmit={handleAddItem} className="space-y-3 text-xs">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Eşya Adı</label>
                      <input 
                        type="text" 
                        placeholder="Örn: VIP Rolü"
                        value={newItem.name}
                        onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                        required
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Fiyat (QC)</label>
                      <input 
                        type="number" 
                        value={newItem.price}
                        onChange={(e) => setNewItem({...newItem, price: Number(e.target.value)})}
                        required
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-yellow-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Otomatik Verilecek Rol</label>
                      <select 
                        value={newItem.roleId}
                        onChange={(e) => setNewItem({...newItem, roleId: e.target.value})}
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none"
                      >
                        <option value="none">Rol Verme (Sadece Envanter)</option>
                        {roles.map(r => (
                          <option key={r.id} value={r.id}>@{r.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Açıklama</label>
                      <input 
                        type="text" 
                        placeholder="Ayrıcalıklar..."
                        value={newItem.description}
                        onChange={(e) => setNewItem({...newItem, description: e.target.value})}
                        className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none"
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition shadow-lg shadow-emerald-500/20"
                    >
                      Mağazaya Ekle
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {shopItems.length === 0 ? (
                    <div className="col-span-2 p-8 text-center bg-[#0e121b] border border-[#1c2333] rounded-2xl text-slate-500 text-xs">
                      Mağazada ürün yok.
                    </div>
                  ) : (
                    shopItems.map((item) => (
                      <div key={item._id} className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-white text-sm">{item.name}</h4>
                          <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                        </div>
                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#1c2333]">
                          <span className="text-yellow-400 text-xs font-bold">{item.price} QC</span>
                          <button 
                            onClick={() => handleDeleteItem(item._id)}
                            className="text-[11px] text-red-400 hover:underline"
                          >
                            Sil
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMIN PANEL */}
          {activeTab === 'admin' && (
            <AdminPanel 
            guildId={guildId}
            users={users}
            setUsers={setUsers}
            setActiveTab={setActiveTab}
            />
          )}

          {/* TAB 5: AUDIT LOGS */}
          {activeTab === 'auditlogs' && (
            <AuditLogs 
              guildId={guildId}
              session={session}
              setActiveTab={setActiveTab}
            />
          )}

          {/* TAB 6: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">Server Settings</h2>
                  <p className="text-xs text-slate-400 mt-1">Sunucuya özel bot yapılandırmaları.</p>
                </div>
                <button 
                  onClick={() => setActiveTab('overview')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ← Geri Dön
                </button>
              </div>

              <div className="bg-[#0e121b] border border-[#1c2333] rounded-2xl p-6 text-center text-slate-400 text-xs">
                Genel bot ayarları çok yakında buradan yönetilebilecektir.
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}