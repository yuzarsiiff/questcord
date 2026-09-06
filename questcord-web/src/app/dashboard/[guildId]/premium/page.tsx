'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Crown, CheckCircle2, CreditCard, ShieldCheck, Star, Loader2, Zap, Lock, LifeBuoy, FileText } from 'lucide-react';

const PLANS = [
  {
    id: 'tier1',
    name: 'Tier 1',
    price: 3,
    emoji: '🟢',
    color: 'from-emerald-500/20 to-emerald-600/5',
    border: 'border-emerald-500/30',
    popular: false,
    features: [
      'Sınırsız Görev (Quest) Hakkı',
      'Sınırsız Mağaza Ürünü',
      '1.5x XP ve Coin Çarpanı',
      'Özel Rol Ödülleri',
      '7/24 Öncelikli Destek'
    ]
  },
  {
    id: 'tier2',
    name: 'Tier 2',
    price: 5,
    emoji: '🔵',
    color: 'from-blue-500/20 to-blue-600/5',
    border: 'border-blue-500/30',
    popular: true,
    features: [
      'Tier 1’deki Tüm Özellikler',
      'Gelişmiş Denetim Kayıtları (Audit Logs)',
      '2x XP ve Coin Çarpanı',
      'Detaylı Sunucu İstatistikleri',
      'Hızlı Komut Yanıt Önceliği'
    ]
  },
  {
    id: 'tier3',
    name: 'Tier 3',
    price: 7,
    emoji: '👑',
    color: 'from-purple-500/20 to-purple-600/5',
    border: 'border-purple-500/30',
    badge: 'EN İYİ SEÇENEK',
    popular: false,
    features: [
      'Tier 2’deki Tüm Özellikler',
      'Web Üzerinden Canlı Ticket Yönetimi',
      'Siteden Doğrudan Destek Yanıtlama',
      '3x XP ve Coin Çarpanı',
      'Tam API Erişimi & Özel Logo Desteği'
    ]
  }
];

export default function DashboardPremiumPage() {
  const router = useRouter();
  const { guildId } = useParams() as { guildId: string };
  const [premiumStatus, setPremiumStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (guildId) {
      fetchData();
    }
  }, [guildId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/guilds/${guildId}/premium`);
      if (res.data?.success) setPremiumStatus(res.data);
    } catch (err) {
      console.error('Premium veri çekme hatası:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (planId: string) => {
    try {
      setPurchasing(planId);
      setError('');
      const res = await api.post('/premium/checkout', { guildId, plan: planId });
      if (res.data?.success && res.data.url) {
        window.location.href = res.data.url;
      } else if (res.data?.success) {
        setShowSuccess(true);
        fetchData();
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Satın alma başlatılamadı');
    } finally {
      setPurchasing(null);
    }
  };

  const handleManualActivate = async (planId: string) => {
    try {
      setPurchasing(planId);
      const res = await api.post('/premium/activate', { guildId, plan: planId });
      if (res.data?.success) {
        setShowSuccess(true);
        fetchData();
      }
    } catch (err) {
      setError('Aktivasyon başarısız');
    } finally {
      setPurchasing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="max-w-md mx-auto bg-gradient-to-b from-emerald-500/10 to-transparent border border-emerald-500/30 rounded-3xl p-8 text-center mt-12">
        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
        </div>
        <h1 className="text-3xl font-black text-white mb-3">🎉 Premium Aktif!</h1>
        <p className="text-slate-400 mb-8">Sunucunuz için seçtiğiniz plan başarıyla etkinleştirildi.</p>
        <button onClick={() => router.push(`/dashboard/${guildId}`)} className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition">
          Panele Dön
        </button>
      </div>
    );
  }

  return (
    <div className="text-white space-y-8 max-w-5xl mx-auto">
      {premiumStatus?.isPremium && (
        <div className="p-4 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Crown className="w-6 h-6 text-amber-400" />
            <div>
              <p className="font-bold text-amber-400 uppercase">{premiumStatus.tier} PLAN AKTİF!</p>
              <p className="text-xs text-slate-400">Bitiş Tarihi: {premiumStatus.expiresAt ? new Date(premiumStatus.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}</p>
            </div>
          </div>
          <button onClick={() => router.push(`/dashboard/${guildId}`)} className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-sm transition">
            Yönetim Paneli
          </button>
        </div>
      )}

      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-sm text-emerald-400 mb-4 font-semibold">
          <Star className="w-4 h-4" /> QuestCord Abonelikleri
        </div>
        <h1 className="text-4xl font-black mb-3">Sunucunuzu <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Yükseltin</span></h1>
        <p className="text-slate-400 max-w-xl mx-auto text-sm">
          Sınırları kaldırın; audit logs, web tabanlı ticket yönetimi ve gelişmiş özelliklerin kilidini açın.
        </p>
      </div>

      {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => (
          <div key={plan.id} className={`relative bg-gradient-to-b ${plan.color} border ${plan.border} rounded-2xl p-6 transition-all hover:scale-[1.02] flex flex-col justify-between ${plan.popular ? 'ring-2 ring-emerald-500/50' : ''}`}>
            {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-emerald-500 text-black text-xs font-extrabold rounded-full">EN ÇOK TERCİH EDİLEN</div>}
            {plan.badge && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-purple-500 text-white text-xs font-extrabold rounded-full">{plan.badge}</div>}
            
            <div>
              <div className="text-center mb-6">
                <span className="text-3xl">{plan.emoji}</span>
                <h3 className="text-2xl font-black mt-2">{plan.name}</h3>
                <div className="mt-3">
                  <span className="text-5xl font-black">${plan.price}</span>
                  <span className="text-slate-400 text-sm"> / ay</span>
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-slate-200 font-medium">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <button onClick={() => handlePurchase(plan.id)} disabled={purchasing !== null} className={`w-full py-3 rounded-xl font-bold transition flex items-center justify-center gap-2 text-xs ${plan.popular ? 'bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold' : 'bg-white/10 hover:bg-white/20 text-white'} disabled:opacity-50`}>
                {purchasing === plan.id ? <><Loader2 className="w-4 h-4 animate-spin" /> İşleniyor...</> : <><CreditCard className="w-4 h-4" /> {plan.name} Satın Al</>}
              </button>
              
              <button onClick={() => handleManualActivate(plan.id)} disabled={purchasing !== null} className="w-full py-2 text-[11px] text-slate-500 hover:text-slate-300 transition">
                {purchasing === plan.id ? 'İşleniyor...' : '🧪 Test İçin Manuel Aktive Et'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        <div className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-xl flex items-center gap-3">
          <FileText className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <h4 className="font-bold text-xs">Audit Logs</h4>
            <p className="text-[11px] text-slate-500">Tier 2 ve Tier 3 ile tam erişim.</p>
          </div>
        </div>
        <div className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-xl flex items-center gap-3">
          <LifeBuoy className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <h4 className="font-bold text-xs">Web Ticket Yönetimi</h4>
            <p className="text-[11px] text-slate-500">Sadece Tier 3 planında aktif.</p>
          </div>
        </div>
        <div className="p-4 bg-[#0e121b] border border-[#1c2333] rounded-xl flex items-center gap-3">
          <Zap className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <h4 className="font-bold text-xs">Sınırsız Özellikler</h4>
            <p className="text-[11px] text-slate-500">Tüm planlarda görev limiti kalkar.</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-slate-500 text-xs pb-6">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        <span>Güvenli Ödeme Altyapısı • Anında Aktivasyon • 7/24 Destek</span>
      </div>
    </div>
  );
}