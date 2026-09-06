'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { Plus, RotateCw } from 'lucide-react';

export default function ShopPage() {
  const { guildId } = useParams() as { guildId: string };
  const { data: session } = useSession();

  const [shopItems, setShopItems] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    price: 150,
    roleId: 'none'
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [shopRes, guildRes] = await Promise.all([
          api.get(`/guilds/${guildId}/shop`),
          api.get(`/guilds/${guildId}`)
        ]);
        
        if (shopRes.data.success) setShopItems(shopRes.data.data);
        if (guildRes.data.success) setRoles(guildRes.data.roles || []);
      } catch (err) {
        console.error('Mağaza veya roller çekilemedi:', err);
      } finally {
        setLoading(false);
      }
    };
    if (guildId) fetchData();
  }, [guildId]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/shop`, { ...newItem, adminId });
      if (res.data.success) {
        setShopItems([...shopItems, res.data.data]);
        setNewItem({ name: '', description: '', price: 150, roleId: 'none' });
        window.dispatchEvent(new CustomEvent('shopUpdate', { detail: 'increase' }));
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
      window.dispatchEvent(new CustomEvent('shopUpdate', { detail: 'decrease' }));
    } catch (err) {
      alert('Eşya silinemedi.');
    }
  };

  if (loading) return <div className="flex justify-center p-12"><RotateCw className="w-8 h-8 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Shop</h2>
          <p className="text-xs text-slate-400 mt-1">QC coin ile satın alınabilecek eşya ve rolleri düzenleyin.</p>
        </div>
        <Link href={`/dashboard/${guildId}`} className="text-xs text-slate-400 hover:text-white">
          ← Geri Dön
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#0e121b] border border-[#1c2333] p-5 rounded-2xl space-y-4 h-fit">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Mağazaya Eşya / Rol Ekle
          </h3>
          <form onSubmit={handleAddItem} className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Eşya Adı</label>
              <input type="text" placeholder="Örn: VIP Rolü" value={newItem.name} onChange={(e) => setNewItem({...newItem, name: e.target.value})} required className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none" />
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Fiyat (QC)</label>
              <input type="number" value={newItem.price} onChange={(e) => setNewItem({...newItem, price: Number(e.target.value)})} required className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-yellow-400 focus:outline-none" />
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Otomatik Verilecek Rol</label>
              <select value={newItem.roleId} onChange={(e) => setNewItem({...newItem, roleId: e.target.value})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none">
                <option value="none">Rol Verme (Sadece Envanter)</option>
                {roles.map(r => <option key={r.id} value={r.id}>@{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Açıklama</label>
              <input type="text" placeholder="Ayrıcalıklar..." value={newItem.description} onChange={(e) => setNewItem({...newItem, description: e.target.value})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none" />
            </div>
            <button type="submit" className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition shadow-lg shadow-emerald-500/20">
              Mağazaya Ekle
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
          {shopItems.length === 0 ? (
            <div className="col-span-2 p-8 text-center bg-[#0e121b] border border-[#1c2333] rounded-2xl text-slate-500 text-xs">Mağazada ürün yok.</div>
          ) : (
            shopItems.map((item) => (
              <div key={item._id} className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-white text-sm">{item.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                </div>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#1c2333]">
                  <span className="text-yellow-400 text-xs font-bold">{item.price} QC</span>
                  <button onClick={() => handleDeleteItem(item._id)} className="text-[11px] text-red-400 hover:underline">Sil</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}