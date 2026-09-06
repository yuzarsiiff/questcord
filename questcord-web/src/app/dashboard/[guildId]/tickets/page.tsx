'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { LifeBuoy, Send, RotateCw, Lock, Star } from 'lucide-react';

export default function TicketsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { data: session } = useSession();

  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [isNotPremium, setIsNotPremium] = useState(false); // Premium kontrolü için state

  // Ticket'ları sunucudan çek
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
        const res = await api.get(`/guilds/${guildId}/tickets?adminId=${adminId}`);
        if (res.data.success) {
          setTickets(res.data.data);
          if (res.data.data.length > 0 && !selectedTicket) {
            setSelectedTicket(res.data.data[0]);
          }
        }
      } catch (err: any) {
        console.error('Ticketlar çekilemedi:', err);
        // Eğer 403 Forbidden dönerse, sunucu Premium değil demektir
        if (err.response?.status === 403) {
          setIsNotPremium(true);
        }
      } finally {
        setLoading(false);
      }
    };
    if (guildId && session) fetchTickets();
  }, [guildId, session]);

  // Panele mesaj gönderme fonksiyonu
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/tickets/${selectedTicket._id}/messages`, {
        message: replyMessage,
        adminId
      });

      if (res.data.success) {
        setSelectedTicket(res.data.data);
        setReplyMessage('');
        setTickets(tickets.map(t => t._id === res.data.data._id ? res.data.data : t));
      }
    } catch (err) {
      alert('Mesaj gönderilemedi.');
    }
  };

  // Siteden Ticket Kapatma Fonksiyonu
  const handleCloseTicket = async () => {
    if (!selectedTicket) return;
    if (!confirm('Bu ticketı kapatmak istediğinize emin misiniz? Discord kanalı kalıcı olarak silinecektir.')) return;

    setClosing(true);
    try {
      const adminId = (session?.user as any)?.id || (session?.user as any)?.sub;
      const res = await api.post(`/guilds/${guildId}/tickets/${selectedTicket._id}/close`, {
        adminId
      });

      if (res.data.success) {
        const updatedTickets = tickets.filter(t => t._id !== selectedTicket._id);
        setTickets(updatedTickets);
        setSelectedTicket(updatedTickets.length > 0 ? updatedTickets[0] : null);
        alert('Ticket başarıyla kapatıldı ve Discord kanalı silindi.');
      } else {
        alert('Ticket kapatılamadı.');
      }
    } catch (err) {
      console.error('Ticket kapatma hatası:', err);
      alert('Sunucuyla iletişim kurulurken bir hata oluştu.');
    } finally {
      setClosing(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><RotateCw className="w-8 h-8 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6 relative">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-emerald-400" /> Destek Talepleri (Tickets)
          </h2>
          <p className="text-xs text-slate-400 mt-1">Discord sunucusundaki aktif destek taleplerini buradan yönetin.</p>
        </div>
        <Link href={`/dashboard/${guildId}`} className="text-xs text-slate-400 hover:text-white">
          ← Geri Dön
        </Link>
      </div>

      {/* EĞER SUNUCU PREMIUM DEĞİLSE GÖRÜNECEK BLUR VE UYARI EKRANI */}
      {isNotPremium ? (
        <div className="relative w-full h-[600px] flex items-center justify-center overflow-hidden rounded-2xl border border-[#1c2333] bg-[#0e121b]">
          {/* Arkadaki Alanı Soluk ve Blur Yapıyoruz */}
          <div className="absolute inset-0 opacity-15 filter blur-md pointer-events-none p-6 grid grid-cols-3 gap-6">
            <div className="bg-slate-800 h-full rounded-xl"></div>
            <div className="col-span-2 bg-slate-800 h-full rounded-xl"></div>
          </div>

          {/* Öndeki Şık Premium Kartı */}
          <div className="relative z-10 text-center p-8 bg-[#141a27]/90 backdrop-blur-xl border border-amber-500/20 rounded-2xl shadow-2xl max-w-md mx-auto">
            <div className="w-16 h-16 bg-gradient-to-tr from-amber-500 to-yellow-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20 text-black">
              <Star className="w-8 h-8 fill-current" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Premium Özellik</h3>
            <p className="text-slate-300 text-xs leading-relaxed mb-6">
              Web üzerinden gelişmiş destek talebi (ticket) yönetimi ve canlı mesajlaşma yalnızca <span className="text-amber-400 font-bold">Premium</span> sunucular için aktiftir. Bu özelliğin kilidini açmak için sunucunuzu yükseltin!
            </p>
            <Link
              href={`/dashboard/${guildId}/premium`}
              className="inline-block px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-black font-extrabold rounded-xl shadow-lg shadow-emerald-500/20 transition-all duration-200 text-xs"
            >
              Premium'a Yükselt
            </Link>
          </div>
        </div>
      ) : (
        /* NORMAL TICKET ARAYÜZÜ */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
          {/* Sol Taraf: Ticket Listesi */}
          <div className="bg-[#0e121b] border border-[#1c2333] rounded-2xl overflow-y-auto p-3 space-y-2">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">Aktif destek talebi bulunmuyor.</div>
            ) : (
              tickets.map((t) => (
                <div
                  key={t._id}
                  onClick={() => setSelectedTicket(t)}
                  className={`p-3 rounded-xl cursor-pointer transition border ${
                    selectedTicket?._id === t._id
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                      : 'bg-[#141a27] border-[#1e273a] text-slate-400 hover:border-[#2a344d]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{t.username || 'Kullanıcı'}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${t.status === 'open' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {t.status === 'open' ? 'Açık' : 'Kapalı'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 truncate">{t.topic || 'Destek Talebi'}</p>
                </div>
              ))
            )}
          </div>

          {/* Sağ Taraf: Mesajlaşma Alanı */}
          <div className="lg:col-span-2 bg-[#0e121b] border border-[#1c2333] rounded-2xl flex flex-col justify-between overflow-hidden">
            {selectedTicket ? (
              <>
                {/* Üst Bilgi ve Kapat Butonu */}
                <div className="p-4 bg-[#141a27] border-b border-[#1c2333] flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-white text-sm">Talep Sahibi: {selectedTicket.username}</h3>
                    <p className="text-[11px] text-slate-400">Konu: {selectedTicket.topic}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 font-semibold">
                      Durum: {selectedTicket.status}
                    </span>
                    <button
                      onClick={handleCloseTicket}
                      disabled={closing}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition flex items-center gap-1.5 text-xs disabled:opacity-50"
                    >
                      <Lock className="w-3.5 h-3.5" /> {closing ? 'Kapatılıyor...' : 'Close Ticket'}
                    </button>
                  </div>
                </div>

                {/* Mesaj Geçmişi */}
                <div className="p-4 overflow-y-auto space-y-3 flex-1">
                  {selectedTicket.messages && selectedTicket.messages.map((m: any, idx: number) => (
                    <div key={idx} className={`flex flex-col ${m.isAdmin ? 'items-end' : 'items-start'}`}>
                      <div className={`max-w-[80%] p-3 rounded-2xl text-xs ${m.isAdmin ? 'bg-emerald-600 text-white' : 'bg-[#141a27] border border-[#1e273a] text-slate-200'}`}>
                        <div className="flex items-center gap-2 mb-1 text-[10px] opacity-70">
                          <span className="font-bold">{m.senderName}</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p>{m.message}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mesaj Gönderme Formu */}
                <form onSubmit={handleSendMessage} className="p-3 bg-[#141a27] border-t border-[#1c2333] flex gap-2">
                  <input
                    type="text"
                    placeholder="Yönetici olarak yanıt yaz..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="flex-1 bg-[#0e121b] border border-[#1e273a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button type="submit" className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition flex items-center gap-1 text-xs">
                    <Send className="w-3.5 h-3.5" /> Gönder
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                Görüntülemek için soldan bir destek talebi seçin.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}