'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { Plus, Trash2, RotateCw } from 'lucide-react';

export default function QuestsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { data: session } = useSession();

  const [quests, setQuests] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [newQuest, setNewQuest] = useState({
    title: '',
    description: '',
    questType: 'messages',
    targetCount: 10,
    rewardCoins: 100,
    rewardXp: 50,
    roleId: 'everyone'
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [questsRes, guildRes] = await Promise.all([
          api.get(`/guilds/${guildId}/quests`),
          api.get(`/guilds/${guildId}`) // Rolleri çekmek için
        ]);
        
        if (questsRes.data.success) setQuests(questsRes.data.data);
        if (guildRes.data.success) setRoles(guildRes.data.roles || []);
      } catch (err) {
        console.error('Görevler veya roller çekilemedi:', err);
      } finally {
        setLoading(false);
      }
    };
    if (guildId) fetchData();
  }, [guildId]);

  const handleAddQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/quests`, { ...newQuest, adminId });
      if (res.data.success) {
        setQuests([...quests, res.data.data]);
        setNewQuest({
          title: '', description: '', questType: 'messages',
          targetCount: 10, rewardCoins: 100, rewardXp: 50, roleId: 'everyone'
          
        });

        
        window.dispatchEvent(new CustomEvent('questUpdate', { detail: 'increase' }));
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

        // Başarılı olduğunda (if res.data.success) bloğunun içine ekle:
        window.dispatchEvent(new CustomEvent('questUpdate', { detail: 'decrease' }));
    } catch (err) {
      alert('Görev silinemedi.');
    }
  };

  if (loading) return <div className="flex justify-center p-12"><RotateCw className="w-8 h-8 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Quest Templates</h2>
          <p className="text-xs text-slate-400 mt-1">Sunucu üyelerine verilecek görevleri buradan tanımlayın.</p>
        </div>
        <Link href={`/dashboard/${guildId}`} className="text-xs text-slate-400 hover:text-white">
          ← Geri Dön
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#0e121b] border border-[#1c2333] p-5 rounded-2xl space-y-4 h-fit">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Yeni Görev Tanımla
          </h3>
          <form onSubmit={handleAddQuest} className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Görev Türü</label>
              <select value={newQuest.questType} onChange={(e) => setNewQuest({...newQuest, questType: e.target.value})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500">
                <option value="messages">💬 Mesaj Görevi</option>
                <option value="games">🎲 Oyun Görevi</option>
                <option value="voice">🎙️ Ses Kanalı Görevi</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Hedef Rol</label>
              <select value={newQuest.roleId} onChange={(e) => setNewQuest({...newQuest, roleId: e.target.value})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500">
                <option value="everyone">@everyone (Tüm Üyeler)</option>
                {roles.map(r => <option key={r.id} value={r.id}>@{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Başlık</label>
              <input type="text" placeholder="Örn: Hafta Sonu Sohbetçisi" value={newQuest.title} onChange={(e) => setNewQuest({...newQuest, title: e.target.value})} required className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Hedef</label>
                <input type="number" value={newQuest.targetCount} onChange={(e) => setNewQuest({...newQuest, targetCount: Number(e.target.value)})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none" />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Ödül (QC)</label>
                <input type="number" value={newQuest.rewardCoins} onChange={(e) => setNewQuest({...newQuest, rewardCoins: Number(e.target.value)})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-yellow-400 focus:outline-none" />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">XP</label>
                <input type="number" value={newQuest.rewardXp} onChange={(e) => setNewQuest({...newQuest, rewardXp: Number(e.target.value)})} className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-emerald-400 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Açıklama</label>
              <textarea rows={2} placeholder="Görev talimatı..." value={newQuest.description} onChange={(e) => setNewQuest({...newQuest, description: e.target.value})} required className="w-full bg-[#141a27] border border-[#1e273a] rounded-xl p-2.5 text-white focus:outline-none" />
            </div>
            <button type="submit" className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition shadow-lg shadow-emerald-500/20">
              Görevi Kaydet
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-3">
          {quests.length === 0 ? (
            <div className="p-8 text-center bg-[#0e121b] border border-[#1c2333] rounded-2xl text-slate-500 text-xs">Aktif görev şablonu bulunmuyor.</div>
          ) : (
            quests.map((q) => (
              <div key={q._id} className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex items-center justify-between hover:border-[#2a344d] transition">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{q.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">Hedef: {q.targetCount}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{q.description}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs font-semibold">
                    <span className="text-yellow-400">🪙 +{q.rewardCoins} QC</span>
                    <span className="text-emerald-400">⚡ +{q.rewardXp} XP</span>
                  </div>
                </div>
                <button onClick={() => handleDeleteQuest(q._id)} className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}