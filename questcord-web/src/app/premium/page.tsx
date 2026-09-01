'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Crown, CheckCircle2, CreditCard, Coins, ArrowLeft, Loader2, ShieldCheck, Zap, Star, Users } from 'lucide-react';

const PLANS = [
  { id: 'starter', name: 'Starter', price: 4.99, emoji: '🟢', color: 'from-emerald-500/20 to-emerald-600/5', border: 'border-emerald-500/30', popular: false, features: ['1.5x XP', '1.5x Coin', '+500 Bonus', 'Özel Rol', '7/24 Destek'], not: ['API', 'Logo'] },
  { id: 'pro', name: 'Pro', price: 14.99, emoji: '🔵', color: 'from-blue-500/20 to-blue-600/5', border: 'border-blue-500/30', popular: true, features: ['2x XP', '2x Coin', '+2000 Bonus', 'Analitik', 'Sınırsız Görev', '7/24 Destek'], not: ['API'] },
  { id: 'enterprise', name: 'Enterprise', price: 49.99, emoji: '💜', color: 'from-purple-500/20 to-purple-600/5', border: 'border-purple-500/30', popular: false, features: ['3x XP', '3x Coin', '+10000 Bonus', 'API Erişimi', 'Özel Logo', 'Öncelikli Destek'], not: [] },
  { id: 'lifetime', name: 'Lifetime', price: 149.99, emoji: '👑', color: 'from-amber-500/20 to-amber-600/5', border: 'border-amber-500/30', badge: 'EN İYİ DEĞER', features: ['5x XP (SÜREKLİ)', '5x Coin (SÜREKLİ)', '+50000 Bonus', 'Ömür Boyu', 'Tam API', 'Özel Destek'], not: [] }
];

function PremiumContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const guildId = searchParams.get('guildId') || '';
  const [premiumStatus, setPremiumStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showCompare, setShowCompare] = useState(false);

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
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-gradient-to-b from-emerald-500/10 to-transparent border border-emerald-500/30 rounded-3xl p-8 text-center">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-black text-white mb-3">🎉 Premium Aktif!</h1>
          <p className="text-slate-400 mb-8">Premium aboneliğiniz başarıyla aktif edildi.</p>
          <button onClick={() => router.push(guildId ? `/dashboard/${guildId}` : '/dashboard')} className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition">
            Panele Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-white">
      <header className="border-b border-[#1c2333]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => router.push(guildId ? `/dashboard/${guildId}` : '/dashboard')} className="flex items-center gap-2 text-slate-400 hover:text-white transition">
            <ArrowLeft className="w-4 h-4" /> Geri
          </button>
          <div className="flex items-center gap-2 font-black text-lg">
            <Crown className="w-5 h-5 text-amber-400" /> QuestCord <span className="text-blue-400">Premium</span>
          </div>
          <div className="w-20" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {premiumStatus?.isPremium && (
          <div className="mb-8 p-4 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="w-6 h-6 text-amber-400" />
              <div>
                <p className="font-bold text-amber-400">{premiumStatus.tier?.toUpperCase()} PLAN AKTİF!</p>
                <p className="text-xs text-slate-400">Bitiş: {premiumStatus.expiresAt ? new Date(premiumStatus.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}</p>
              </div>
            </div>
            <button onClick={() => router.push(`/dashboard/${guildId}`)} className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-sm transition">
              Yönet
            </button>
          </div>
        )}

        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-sm text-blue-400 mb-4">
            <Star className="w-4 h-4" /> 1000+ Aktif Sunucu
          </div>
          <h1 className="text-5xl font-black mb-4">Sunucunuzu <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Güçlendirin</span></h1>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">Premium ile kullanıcılarınız daha hızlı seviye atlar.</p>
          <button onClick={() => setShowCompare(!showCompare)} className="mt-4 text-sm text-slate-500 hover:text-slate-300 transition">
            {showCompare ? 'Karşılaştırmayı gizle' : 'Planları karşılaştır'}
          </button>
        </div>

        {showCompare && (
          <div className="mb-12 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1c2333]">
                  <th className="text-left p-3 text-slate-400">Özellik</th>
                  {PLANS.map(p => (
                    <th key={p.id} className={`p-3 text-center ${p.popular ? 'text-blue-400' : 'text-slate-400'}`}>{p.emoji} {p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([
                  ['XP Çarpanı', ['1x', '1.5x', '2x', '3x', '5x']],
                  ['Coin Çarpanı', ['1x', '1.5x', '2x', '3x', '5x']],
                  ['Başlangıç Bonusu', ['100', '500', '2000', '10000', '50000']],
                  ['Gelişmiş Analitik', ['❌', '✅', '✅', '✅', '✅']],
                  ['Özel Rol Ödülü', ['❌', '✅', '✅', '✅', '✅']],
                  ['Tam API Erişimi', ['❌', '❌', '❌', '✅', '✅']]
                ] as [string, string[]][]).map(([f, v], i) => (
                  <tr key={i} className="border-b border-[#1c2333]/50">
                    <td className="p-3 text-slate-400">{f}</td>
                    {v.map((val: string, j: number) => (
                      <td key={j} className={`p-3 text-center ${val === '❌' ? 'text-red-400' : 'text-emerald-400'}`}>{val}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {error && <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {PLANS.map((plan) => (
            <div key={plan.id} className={`relative bg-gradient-to-b ${plan.color} border ${plan.border} rounded-2xl p-6 transition-all hover:scale-[1.02] ${plan.popular ? 'ring-2 ring-blue-500/50' : ''}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-500 text-white text-xs font-bold rounded-full">EN POPÜLER</div>}
              {plan.badge && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-500 text-black text-xs font-bold rounded-full">{plan.badge}</div>}
              
              <div className="text-center mb-6">
                <span className="text-3xl">{plan.emoji}</span>
                <h3 className="text-xl font-black mt-2">{plan.name}</h3>
                <div className="mt-2">
                  <span className="text-4xl font-black">${plan.price}</span>
                  <span className="text-slate-400 text-sm">/{plan.id === 'lifetime' ? 'Sürekli' : 'ay'}</span>
                </div>
              </div>

              <ul className="space-y-2 mb-6">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-slate-300">{f}</span>
                  </li>
                ))}
              </ul>

              {plan.not.length > 0 && (
                <ul className="space-y-1 mb-4 opacity-50">
                  {plan.not.map((f, i) => (
                    <li key={i} className="text-xs text-slate-500">✗ {f}</li>
                  ))}
                </ul>
              )}

              <button onClick={() => handlePurchase(plan.id)} disabled={purchasing !== null} className={`w-full py-3 rounded-xl font-bold transition ${plan.popular ? 'bg-blue-500 hover:bg-blue-400 text-black' : 'bg-white/10 hover:bg-white/20 text-white'} disabled:opacity-50`}>
                {purchasing === plan.id ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Yönlendiriliyor...</span> : <><CreditCard className="w-4 h-4 inline mr-2" /> {plan.id === 'lifetime' ? 'Sürekli Al' : 'Satın Al'}</>}
              </button>
              
              <button onClick={() => handleManualActivate(plan.id)} disabled={purchasing !== null} className="w-full py-2 mt-2 text-xs text-slate-500 hover:text-slate-300 transition">
                {purchasing === plan.id ? '...' : '🧪 Manuel Aktive Et'}
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="p-5 bg-[#0e121b] border border-[#1c2333] rounded-xl">
            <Zap className="w-6 h-6 text-yellow-400 mb-3" />
            <h4 className="font-bold mb-1">Hızlı XP</h4>
            <p className="text-xs text-slate-500">5 kata kadar XP hızı.</p>
          </div>
          <div className="p-5 bg-[#0e121b] border border-[#1c2333] rounded-xl">
            <Coins className="w-6 h-6 text-yellow-400 mb-3" />
            <h4 className="font-bold mb-1">Bonus Coinler</h4>
            <p className="text-xs text-slate-500">Günlük bonus ve ödüller.</p>
          </div>
          <div className="p-5 bg-[#0e121b] border border-[#1c2333] rounded-xl">
            <Users className="w-6 h-6 text-yellow-400 mb-3" />
            <h4 className="font-bold mb-1">Aktif Topluluk</h4>
            <p className="text-xs text-slate-500">1000+ sunucu kullanıyor.</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span>Stripe güvenli ödeme • 30 gün iade • SSL şifreli</span>
        </div>
      </main>
    </div>
  );
}

export default function PremiumPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b0e14] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-400" /></div>}>
      <PremiumContent />
    </Suspense>
  );
}
