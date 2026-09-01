'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { Plus, Trash2, RotateCw, Search, UserCheck, AlertCircle, CheckCircle2, Minus, Zap, Users, Package } from 'lucide-react';

interface Role { id: string; name: string; color: string; }
interface ShopItem { _id: string; name: string; description: string; price: number; roleId?: string; }
interface UserProfile { _id: string; userId: string; coins: number; xp: number; }
interface Member { id: string; username: string; globalName: string; avatar: string; bot: boolean; }

interface Props {
  guildId: string;
  session: any;
  roles: Role[];
  shopItems: ShopItem[];
  setShopItems: (v: ShopItem[]) => void;
  users: UserProfile[];
  setUsers: (v: UserProfile[]) => void;
  setActiveTab: (t: any) => void;
}

export default function AdminPanel({ guildId, roles, shopItems, setShopItems, users, setUsers, setActiveTab }: Props) {
  const { data: sessionData } = useSession();
  const [subTab, setSubTab] = useState<'economy' | 'shop'>('economy');
  const [members, setMembers] = useState<Member[]>([]);
  const [selected, setSelected] = useState<Member | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<'add' | 'remove'>('add');
  const [coins, setCoins] = useState(100);
  const [xp, setXp] = useState(50);
  const [action, setAction] = useState<'coin' | 'xp' | 'both'>('both');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{t: 'ok' | 'err'; txt: string} | null>(null);
  const [item, setItem] = useState({ name: '', description: '', price: 100, roleId: 'none' });
  const [itemBusy, setItemBusy] = useState(false);

  useEffect(() => {
    api.get(`/guilds/${guildId}/members`).then(r => { if (r.data.success) setMembers(r.data.data); }).catch(console.error).finally(() => setLoading(false));
  }, [guildId]);

  const filtered = members.filter(m => {
    const s = search.toLowerCase();
    return m.username.toLowerCase().includes(s) || m.globalName.toLowerCase().includes(s) || m.id.includes(s);
  });

  const bal = () => {
    if (!selected) return { coins: 0, xp: 0 };
    const u = users.find(x => x.userId === selected.id);
    return { coins: u?.coins || 0, xp: u?.xp || 0 };
  };

  const handleAdjust = async () => {
    if (!selected) { setMsg({ t: 'err', txt: 'Uye secin!' }); return; }
    setBusy(true); setMsg(null);
    try {
      const adminId = (sessionData?.user as any)?.id || (sessionData?.user as any)?.sub;
      if (!adminId) { setMsg({ t: 'err', txt: 'Oturum hatasi!' }); setBusy(false); return; }
      const body = action === 'coin' ? { coins, xp: 0, adminId, action: type } : action === 'xp' ? { coins: 0, xp, adminId, action: type } : { coins, xp, adminId, action: type };
      const r = await api.post(`/guilds/${guildId}/users/${selected.id}/adjust`, body);
      if (r.data.success) {
        setMsg({ t: 'ok', txt: type === 'add' ? 'Verildi!' : 'Geri alindi!' });
        setUsers(users.map(u => u.userId === selected.id ? { ...u, coins: type === 'add' ? u.coins + coins : Math.max(0, u.coins - coins), xp: type === 'add' ? u.xp + xp : Math.max(0, u.xp - xp) } : u));
      }
    } catch (e: any) { setMsg({ t: 'err', txt: e.response?.data?.message || 'Hata!' }); }
    finally { setBusy(false); }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault(); setItemBusy(true);
    try {
      const r = await api.post(`/guilds/${guildId}/shop`, item);
      if (r.data.success) { setShopItems([...shopItems, r.data.data]); setItem({ name: '', description: '', price: 100, roleId: 'none' }); }
    } catch (err) { console.error(err); }
    finally { setItemBusy(false); }
  };

  const delItem = async (id: string) => {
    if (!confirm('Silinsin mi?')) return;
    try { await api.delete(`/guilds/${guildId}/shop/${id}`); setShopItems(shopItems.filter(i => i._id !== id)); }
    catch (err) { console.error(err); }
  };
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#141a27] border border-[#1e273a] rounded-2xl text-yellow-400">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Yonetim Paneli</h1>
            <p className="text-xs text-slate-400 mt-1">Uyelerin coin ve XP'lerini yonet, magazayi duzenle.</p>
          </div>
        </div>
        <button onClick={() => setActiveTab('overview')} className="text-xs text-slate-400 hover:text-white">Geri Don</button>
      </div>
      <div className="flex gap-6">
        <div className="w-80 shrink-0 space-y-4">
          {selected ? (
            <div className="p-4 bg-[#141a27] border border-[#1e273a] rounded-2xl">
              <div className="flex items-center gap-3 mb-3">
                <img src={selected.avatar || `https://cdn.discordapp.com/embed/avatars/0.png`} alt="" className="w-10 h-10 rounded-full border-2 border-emerald-500/50" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{selected.globalName || selected.username}</p>
                  <p className="text-[10px] text-slate-500">@{selected.username}</p>
                </div>
                <button onClick={() => setSelected(null)} className="p-1 text-slate-500 hover:text-white">X</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#0e121b] p-2 rounded-lg text-center">
                  <p className="text-sm font-bold text-yellow-400">{bal().coins.toLocaleString()}</p>
                  <p className="text-[9px] text-slate-500">Coin</p>
                </div>
                <div className="bg-[#0e121b] p-2 rounded-lg text-center">
                  <p className="text-sm font-bold text-emerald-400">{bal().xp.toLocaleString()}</p>
                  <p className="text-[9px] text-slate-500">XP</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-[#141a27] border border-[#1e273a] border-dashed rounded-2xl text-center">
              <AlertCircle className="w-6 h-6 text-slate-500 mx-auto mb-2" />
              <p className="text-xs text-slate-400">Sagdan bir uye secin</p>
            </div>
          )}
          <div className="flex bg-[#141a27] rounded-xl p-1 border border-[#1e273a]">
            <button onClick={() => setSubTab('economy')} className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${subTab === 'economy' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-white'}`}>
              <Zap className="w-3 h-3" /> Economy
            </button>
            <button onClick={() => setSubTab('shop')} className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${subTab === 'shop' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-white'}`}>
              <Package className="w-3 h-3" /> Magaza
            </button>
          </div>

          {subTab === 'economy' && (
            <div className="space-y-3">
              {!selected ? (
                <div className="p-6 bg-[#141a27] border border-[#1e273a] rounded-xl text-center">
                  <AlertCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">Islem yapmak icin sagdan bir uye secin.</p>
                </div>
              ) : (
                <div>
                  <div className="bg-[#141a27] border border-[#1e273a] rounded-xl p-4 space-y-3">
                    <p className="text-[10px] text-slate-500 font-bold uppercase">Islem Turu</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setType('add')} className={`p-2.5 rounded-lg border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${type === 'add' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-[#0e121b] border-[#1c2333] text-slate-400 hover:text-white'}`}><Plus className="w-3.5 h-3.5" /> Ekle</button>
                      <button onClick={() => setType('remove')} className={`p-2.5 rounded-lg border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${type === 'remove' ? 'bg-red-500/10 border-red-500/50 text-red-400' : 'bg-[#0e121b] border-[#1c2333] text-slate-400 hover:text-white'}`}><Minus className="w-3.5 h-3.5" /> Cikar</button>
                    </div>
                  </div>
                  <div className="bg-[#141a27] border border-[#1e273a] rounded-xl p-4 space-y-3">
                    <p className="text-[10px] text-slate-500 font-bold uppercase">Ne Verilecek</p>
                    <div className="grid grid-cols-3 gap-2">
                      <button onClick={() => setAction('both')} className={`p-2 rounded-lg border text-[10px] font-semibold transition ${action === 'both' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#0e121b] border-[#1c2333] text-slate-400'}`}>Hepsi</button>
                      <button onClick={() => setAction('coin')} className={`p-2 rounded-lg border text-[10px] font-semibold transition ${action === 'coin' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#0e121b] border-[#1c2333] text-slate-400'}`}>Coin</button>
                      <button onClick={() => setAction('xp')} className={`p-2 rounded-lg border text-[10px] font-semibold transition ${action === 'xp' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 'bg-[#0e121b] border-[#1c2333] text-slate-400'}`}>XP</button>
                    </div>
                    {(action === 'coin' || action === 'both') && (
                      <div>
                        <label className="text-[10px] text-yellow-400 font-semibold block mb-1">{type === 'add' ? 'Eklenecek Coin' : 'Alinacak Coin'}</label>
                        <input type="number" value={coins} onChange={(e) => setCoins(Number(e.target.value))} min="0" className="w-full bg-[#0e121b] border border-[#1c2333] rounded-xl p-3 text-yellow-400 font-bold focus:outline-none focus:border-yellow-500" />
                      </div>
                    )}
                    {(action === 'xp' || action === 'both') && (
                      <div>
                        <label className="text-[10px] text-emerald-400 font-semibold block mb-1">{type === 'add' ? 'Eklenecek XP' : 'Alinacak XP'}</label>
                        <input type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} min="0" className="w-full bg-[#0e121b] border border-[#1c2333] rounded-xl p-3 text-emerald-400 font-bold focus:outline-none focus:border-emerald-500" />
                      </div>
                    )}
                  </div>
                  {msg && (
                    <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${msg.t === 'ok' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                      {msg.t === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      {msg.txt}
                    </div>
                  )}
                  <button onClick={handleAdjust} disabled={busy} className={`w-full py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 ${type === 'add' ? 'bg-emerald-500 hover:bg-emerald-400 text-black' : 'bg-red-500 hover:bg-red-400 text-white'} disabled:opacity-50`}>
                    {busy ? <RotateCw className="w-4 h-4 animate-spin" /> : type === 'add' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                    {type === 'add' ? 'Onayla ve Ver' : 'Onayla ve Geri Al'}
                  </button>
                </div>
              )}
            </div>
          )}
          {subTab === 'shop' && (
            <div className="space-y-4">
              <form onSubmit={addItem} className="bg-[#141a27] border border-[#1e273a] rounded-xl p-4 space-y-3">
                <h4 className="text-sm font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-400" />Yeni Urun</h4>
                <input type="text" placeholder="Urun adi" value={item.name} onChange={(e) => setItem({...item, name: e.target.value})} required className="w-full bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                <input type="number" placeholder="Fiyat" value={item.price} onChange={(e) => setItem({...item, price: Number(e.target.value)})} required min="1" className="w-full bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-yellow-400 focus:outline-none focus:border-emerald-500" />
                <input type="text" placeholder="Aciklama" value={item.description} onChange={(e) => setItem({...item, description: e.target.value})} className="w-full bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                <div className="flex gap-2">
                  <select value={item.roleId} onChange={(e) => setItem({...item, roleId: e.target.value})} className="flex-1 bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500">
                    <option value="none">Rol Yok</option>
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button type="submit" disabled={itemBusy} className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-lg transition flex items-center gap-1">{itemBusy ? <RotateCw className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}Ekle</button>
                </div>
              </form>
              <div>
                <h4 className="text-sm font-bold text-white mb-3">Mevcut Urunler ({shopItems.length})</h4>
                {shopItems.length === 0 ? (
                  <div className="p-6 bg-[#141a27] border border-[#1e273a] rounded-xl text-center text-slate-500 text-xs">Henuz urun yok.</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {shopItems.map(i => (
                      <div key={i._id} className="p-3 bg-[#141a27] border border-[#1e273a] rounded-xl flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-white truncate">{i.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{i.description}</p>
                          <p className="text-[10px] text-yellow-400 mt-1">{i.price.toLocaleString()} QC</p>
                        </div>
                        <button onClick={() => delItem(i._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition ml-2 shrink-0"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 bg-[#141a27] border border-[#1e273a] rounded-2xl p-4 flex flex-col h-[700px]">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Uyeler</h3>
            <span className="ml-auto text-[10px] text-slate-500">{filtered.length} kisi</span>
          </div>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="Uye ara..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-[#0e121b] border border-[#1c2333] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {loading ? (
              <div className="flex items-center justify-center flex-1 text-slate-500 text-xs">Yukleniyor...</div>
            ) : filtered.length === 0 ? (
              <div className="flex items-center justify-center flex-1 text-slate-500 text-xs">Uye bulunamadi.</div>
            ) : filtered.map(m => {
              const u = users.find(x => x.userId === m.id);
              return (
                <button key={m.id} onClick={() => { setSelected(m); setMsg(null); }} className={`w-full flex items-center gap-2.5 p-2 rounded-xl transition text-left ${selected?.id === m.id ? 'bg-emerald-500/10 border border-emerald-500/30' : 'hover:bg-[#1c2333] border border-transparent'}`}>
                  <img src={m.avatar || `https://cdn.discordapp.com/embed/avatars/0.png`} alt="" className="w-8 h-8 rounded-full shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{m.globalName || m.username}</p>
                    <p className="text-[10px] text-slate-500">{u?.coins?.toLocaleString() || 0} Coin | {u?.xp?.toLocaleString() || 0} XP</p>
                  </div>
                  {selected?.id === m.id && <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
