'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { Coins, Plus, Trash2, RotateCw, Search, ShoppingBag, UserCheck, AlertCircle, CheckCircle2, Minus } from 'lucide-react';

interface Role { id: string; name: string; color: string; }
interface ShopItem { _id: string; name: string; description: string; price: number; roleId?: string; }
interface UserProfile { _id: string; userId: string; coins: number; xp: number; username?: string; globalName?: string; avatar?: string; }
interface Member { id: string; username: string; globalName: string; avatar: string; nickname?: string; bot: boolean; }

interface AdminPanelProps {
  guildId: string; session: any; roles: Role[]; shopItems: ShopItem[];
  setShopItems: React.Dispatch<React.SetStateAction<ShopItem[]>>;
  users: UserProfile[]; setUsers: React.Dispatch<React.SetStateAction<UserProfile[]>>;
  setActiveTab: (tab: any) => void;
}

export default function AdminPanel({ guildId, session, roles, shopItems, setShopItems, users, setUsers, setActiveTab }: AdminPanelProps) {
  const { data: sessionData } = useSession();
  const [adminSubTab, setAdminSubTab] = useState<'economy' | 'shop'>('economy');
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [adjustType, setAdjustType] = useState<'add' | 'remove'>('add');
  const [adjustCoins, setAdjustCoins] = useState(100);
  const [adjustXp, setAdjustXp] = useState(50);
  const [adjustAction, setAdjustAction] = useState<'coin' | 'xp' | 'both'>('both');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [newItem, setNewItem] = useState({ name: '', description: '', price: 100, roleId: 'none' });
  const [shopLoading, setShopLoading] = useState(false);

  useEffect(() => {
    api.get(`/guilds/${guildId}/members`).then(res => { if (res.data.success) setMembers(res.data.data); }).catch(console.error).finally(() => setLoadingMembers(false));
  }, [guildId]);

  const filteredMembers = members.filter(m => {
    const s = memberSearch.toLowerCase();
    return m.username.toLowerCase().includes(s) || m.globalName.toLowerCase().includes(s) || m.nickname?.toLowerCase().includes(s) || m.id.includes(s);
  });

  const getBalance = () => { if (!selectedMember) return { coins: 0, xp: 0 }; const u = users.find(x => x.userId === selectedMember.id); return { coins: u?.coins || 0, xp: u?.xp || 0 }; };

  const handleAdjust = async () => {
    if (!selectedMember) { setActionMessage({ type: 'error', text: 'Üye seçin!' }); return; }
    setActionLoading(true); setActionMessage(null);
    try {
      const adminId = (sessionData?.user as any)?.id || (sessionData?.user as any)?.sub;
      if (!adminId) { setActionMessage({ type: 'error', text: 'Oturum hatası!' }); setActionLoading(false); return; }
      let res;
      if (adjustAction === 'coin') res = await api.post(`/guilds/${guildId}/users/${selectedMember.id}/adjust`, { coins: adjustCoins, xp: 0, adminId, action: adjustType });
      else if (adjustAction === 'xp') res = await api.post(`/guilds/${guildId}/users/${selectedMember.id}/adjust`, { coins: 0, xp: adjustXp, adminId, action: adjustType });
      else res = await api.post(`/guilds/${guildId}/users/${selectedMember.id}/adjust`, { coins: adjustCoins, xp: adjustXp, adminId, action: adjustType });
      if (res.data.success) {
        const u = res.data.data;
        setUsers(prev => { const ex = prev.find(x => x.userId === u.userId); if (ex) return prev.map(x => x.userId === u.userId ? {...x, ...u} : x); return [...prev, {...u, _id: u._id?.toString() || '', userId: u.userId}]; });
        setActionMessage({ type: 'success', text: `${selectedMember.globalName || selectedMember.username}: 🪙 ${u.coins} | ⚡ ${u.xp}` });
      } else setActionMessage({ type: 'error', text: res.data.error });
    } catch (err: any) { setActionMessage({ type: 'error', text: err.response?.data?.error }); } finally { setActionLoading(false); }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault(); setShopLoading(true);
    try {
      const res = await api.post(`/guilds/${guildId}/shop`, newItem);
      if (res.data.success) {
        setShopItems([...shopItems, res.data.data]);
        setNewItem({ name: '', description: '', price: 100, roleId: 'none' });
      }
    } catch (err) {
      console.error('Eşya eklenemedi:', err);
    } finally {
      setShopLoading(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Silinsin mi?')) return;
    try {
      const res = await api.delete(`/guilds/${guildId}/shop/${itemId}`);
      if (res.data.success) setShopItems(shopItems.filter(i => i._id !== itemId));
    } catch (err) {
      console.error('Eşya silinemedi:', err);
    }
  };

  const bal = getBalance();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h2 className="text-2xl font-black text-white">Admin Paneli</h2><p className="text-xs text-slate-400 mt-1">Üyeleri ve mağazayı yönet.</p></div>
        <button onClick={() => setActiveTab('overview')} className="text-xs text-slate-400 hover:text-white">← Geri</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SOL: Üye Listesi */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#0e121b] border border-[#1c2333] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1c2333]"><h3 className="text-sm font-bold text-white flex items-center gap-2"><UserCheck className="w-4 h-4 text-emerald-400" />Sunucu Üyeleri</h3></div>
            <div className="px-4 py-2 border-b border-[#1c2333]">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="Üye ara..." value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} className="w-full bg-[#141a27] border border-[#1e273a] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
              </div>
            </div>
            <div className="max-h-[500px] overflow-y-auto">
              {loadingMembers ? (
                <div className="p-6 text-center text-slate-500 text-xs"><RotateCw className="w-5 h-5 animate-spin mx-auto mb-2" />Yükleniyor...</div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs">Üye bulunamadı.</div>
              ) : (
                <div className="divide-y divide-[#1c2333]">
                  {filteredMembers.slice(0, 50).map((m) => (
                    <div key={m.id} onClick={() => setSelectedMember(m)} className={`px-4 py-2.5 flex items-center gap-3 hover:bg-[#141a27] transition cursor-pointer ${selectedMember?.id === m.id ? 'bg-emerald-500/10 border-l-2 border-emerald-500' : ''}`}>
                      <img src={m.avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'} className="w-8 h-8 rounded-full" alt={m.username} />
                      <div className="flex-1 min-w-0"><p className="text-xs font-bold text-white truncate">{m.nickname || m.globalName || m.username}</p><p className="text-[10px] text-slate-500 font-mono">@{m.username}</p></div>
                      <span className="text-[10px] text-slate-600 font-mono">#{m.id.slice(-4)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-[#0e121b] border border-[#1c2333] rounded-2xl overflow-hidden">
            <div className="flex border-b border-[#1c2333]">
              <button onClick={() => setAdminSubTab('economy')} className={`flex-1 px-4 py-3 text-xs font-bold transition flex items-center justify-center gap-2 ${adminSubTab === 'economy' ? 'bg-emerald-500/10 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-400 hover:text-white hover:bg-[#141a27]'}`}><Coins className="w-4 h-4" />Economy & XP</button>
              <button onClick={() => setAdminSubTab('shop')} className={`flex-1 px-4 py-3 text-xs font-bold transition flex items-center justify-center gap-2 ${adminSubTab === 'shop' ? 'bg-emerald-500/10 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-400 hover:text-white hover:bg-[#141a27]'}`}><ShoppingBag className="w-4 h-4" />Mağaza Yönetimi</button>
            </div>
            <div className="p-5">
              {selectedMember && <div className="mb-5 p-4 bg-[#141a27] border border-[#1e273a] rounded-xl flex items-center gap-4"><img src={selectedMember.avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'} className="w-12 h-12 rounded-full" alt={selectedMember.username} /><div className="flex-1"><h4 className="text-sm font-bold text-white">{selectedMember.nickname || selectedMember.globalName || selectedMember.username}</h4><p className="text-xs text-slate-500">@{selectedMember.username}</p></div><div className="text-right"><p className="text-xs text-yellow-400 font-bold">🪙 {bal.coins.toLocaleString()} QC</p><p className="text-xs text-emerald-400 font-bold">⚡ {bal.xp.toLocaleString()} XP</p></div></div>}
              {actionMessage && <div className={`mb-4 p-3 rounded-xl flex items-center gap-2 text-xs ${actionMessage.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>{actionMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}{actionMessage.text}</div>}
              {adminSubTab === 'economy' && <div className="space-y-4">
                {!selectedMember && <div className="text-center py-8 text-slate-500 text-xs"><UserCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />Sol taraftan üye seçin.</div>}
                {selectedMember && (<>
                  <div className="grid grid-cols-2 gap-3"><button onClick={() => setAdjustType('add')} className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${adjustType === 'add' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-[#141a27] border-[#1e273a] text-slate-400 hover:border-emerald-500/30'}`}><Plus className="w-4 h-4" />Ekle</button><button onClick={() => setAdjustType('remove')} className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${adjustType === 'remove' ? 'bg-red-500/10 border-red-500/50 text-red-400' : 'bg-[#141a27] border-[#1e273a] text-slate-400 hover:border-red-500/30'}`}><Minus className="w-4 h-4" />Geri Al</button></div>
                  <div className="grid grid-cols-3 gap-2"><button onClick={() => setAdjustAction('both')} className={`p-2 rounded-lg border text-xs font-semibold transition ${adjustAction === 'both' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#141a27] border-[#1e273a] text-slate-400'}`}>🪙⚡ Her İkisi</button><button onClick={() => setAdjustAction('coin')} className={`p-2 rounded-lg border text-xs font-semibold transition ${adjustAction === 'coin' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#141a27] border-[#1e273a] text-slate-400'}`}>🪙 Coin</button><button onClick={() => setAdjustAction('xp')} className={`p-2 rounded-lg border text-xs font-semibold transition ${adjustAction === 'xp' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#141a27] border-[#1e273a] text-slate-400'}`}>⚡ XP</button></div>
                  <div className="grid grid-cols-2 gap-3">{(adjustAction === 'coin' || adjustAction === 'both') && <div><label className="text-xs text-slate-400 font-semibold block mb-1.5">{adjustType === 'add' ? 'Eklenecek' : 'Alınacak'} Coin</label><input type="number" value={adjustCoins} onChange={(e) => setAdjustCoins(Number(e.target.value))} min="0" className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-3 text-yellow-400 font-bold focus:outline-none focus:border-yellow-500" /></div>}{(adjustAction === 'xp' || adjustAction === 'both') && <div><label className="text-xs text-slate-400 font-semibold block mb-1.5">{adjustType === 'add' ? 'Eklenecek' : 'Alınacak'} XP</label><input type="number" value={adjustXp} onChange={(e) => setAdjustXp(Number(e.target.value))} min="0" className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-3 text-emerald-400 font-bold focus:outline-none focus:border-emerald-500" /></div>}</div>
                  <button onClick={handleAdjust} disabled={actionLoading} className={`w-full py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 ${adjustType === 'add' ? 'bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-black' : 'bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-400 hover:to-rose-400 text-white'} disabled:opacity-50`}>{actionLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : adjustType === 'add' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}{adjustType === 'add' ? 'Onayla ve Ver' : 'Onayla ve Geri Al'}</button>
                </>)}
              </div>}
              {adminSubTab === 'shop' && <div className="space-y-5">
                <form onSubmit={handleAddItem} className="space-y-3 p-4 bg-[#141a27] border border-[#1e273a] rounded-xl"><h4 className="text-sm font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-400" />Yeni Ürün Ekle</h4><div className="grid grid-cols-2 gap-3"><input type="text" placeholder="Ürün adı" value={newItem.name} onChange={(e) => setNewItem({...newItem, name: e.target.value})} required className="bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" /><input type="number" placeholder="Fiyat" value={newItem.price} onChange={(e) => setNewItem({...newItem, price: Number(e.target.value)})} required min="1" className="bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-yellow-400 placeholder-slate-500 focus:outline-none focus:border-emerald-500" /></div><input type="text" placeholder="Açıklama" value={newItem.description} onChange={(e) => setNewItem({...newItem, description: e.target.value})} className="w-full bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" /><div className="flex gap-2"><select value={newItem.roleId} onChange={(e) => setNewItem({...newItem, roleId: e.target.value})} className="flex-1 bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"><option value="none">Rol Yok</option>{roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select><button type="submit" disabled={shopLoading} className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-lg transition flex items-center gap-1">{shopLoading ? <RotateCw className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}Ekle</button></div></form>
                <div><h4 className="text-sm font-bold text-white mb-3">Mevcut Ürünler ({shopItems.length})</h4>{shopItems.length === 0 ? <div className="p-6 bg-[#0e121b] border border-[#1c2333] rounded-xl text-center text-slate-500 text-xs">Henüz ürün yok.</div> : <div className="space-y-2">{shopItems.map(item => (<div key={item._id} className="p-3 bg-[#0e121b] border border-[#1c2333] rounded-xl flex items-center justify-between"><div className="flex-1"><p className="text-xs font-bold text-white">{item.name}</p><p className="text-[10px] text-slate-500 mt-0.5">{item.description}</p><p className="text-[10px] text-yellow-400 mt-1">🪙 {item.price.toLocaleString()} QC</p></div><button onClick={() => handleDeleteItem(item._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition"><Trash2 className="w-4 h-4" /></button></div>))}</div>}</div>
              </div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}