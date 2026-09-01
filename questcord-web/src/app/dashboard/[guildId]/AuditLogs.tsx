'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import api from '@/lib/api';
import { Search, Shield, AlertCircle, CheckCircle2, ShoppingCart, Plus, Minus, Zap, Clock, ArrowLeft } from 'lucide-react';

interface AuditLogEntry {
  _id: string;
  action: string;
  actorId: string | null;
  actorName: string;
  targetId: string | null;
  targetName: string;
  coins: number;
  xp: number;
  itemId: string | null;
  itemName: string;
  price: number;
  details: string;
  createdAt: string;
}

const ACTION_CONFIG: Record<string, { label: string; icon: any; color: string; bg: string; border: string }> = {
  coins_add:        { label: 'Coins Added',     icon: Plus,       color: 'text-yellow-400',   bg: 'bg-yellow-500/10',   border: 'border-yellow-500/30' },
  coins_remove:     { label: 'Coins Removed',   icon: Minus,      color: 'text-red-400',      bg: 'bg-red-500/10',      border: 'border-red-500/30' },
  xp_add:           { label: 'XP Granted',      icon: Zap,        color: 'text-emerald-400',  bg: 'bg-emerald-500/10',  border: 'border-emerald-500/30' },
  xp_remove:        { label: 'XP Revoked',      icon: Minus,      color: 'text-orange-400',   bg: 'bg-orange-500/10',   border: 'border-orange-500/30' },
  coins_xp_add:     { label: 'Coins & XP Added',icon: Plus,       color: 'text-yellow-400',   bg: 'bg-yellow-500/10',   border: 'border-yellow-500/30' },
  coins_xp_remove:  { label: 'Coins & XP Taken',icon: Minus,      color: 'text-red-400',      bg: 'bg-red-500/10',      border: 'border-red-500/30' },
  item_purchase:    { label: 'Shop Purchase',   icon: ShoppingCart, color: 'text-blue-400',   bg: 'bg-blue-500/10',     border: 'border-blue-500/30' },
  item_create:      { label: 'Item Created',    icon: Plus,       color: 'text-green-400',    bg: 'bg-green-500/10',    border: 'border-green-500/30' },
  item_delete:      { label: 'Item Deleted',    icon: Minus,      color: 'text-red-400',      bg: 'bg-red-500/10',      border: 'border-red-500/30' },
};

const DEFAULT_CONFIG = { label: 'Unknown', icon: Shield, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/30' };

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
}

interface Props {
  guildId: string;
  session: any;
  setActiveTab: (t: any) => void;
}

export default function AuditLogs({ guildId, session, setActiveTab }: Props) {
  const { data: sessionData } = useSession();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;

  const fetchLogs = async () => {
    setLoading(true); setError('');
    try {
      const adminId = (sessionData?.user as any)?.id || (sessionData?.user as any)?.sub;
      // Tüm logları çekip filtrelemeyi frontend üzerinden güvenli yapacağız (Böylece backend action filtresi uyuşmazlığı logların kaybolmasına yol açmaz)
      const r = await api.get(`/guilds/${guildId}/audit-logs`, { params: { adminId, limit: 500 } });
      if (r.data.success) {
        setLogs(r.data.data || []);
      } else {
        setError(r.data.error || 'Failed to load audit logs.');
      }
    } catch (e: any) { 
      setError(e.response?.data?.error || 'Connection error.'); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchLogs(); }, [guildId]);

  // Frontend filtreleme (Hem arama kutusu hem de buton filtreleri artık kusursuz çalışacak)
  const filtered = logs.filter(l => {
    // Kategori Filtresi
    if (filter !== 'all' && l.action !== filter) return false;

    // Arama Kutusu Filtresi
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      l.actorName?.toLowerCase().includes(s) || 
      l.targetName?.toLowerCase().includes(s) || 
      l.details?.toLowerCase().includes(s) || 
      l.itemName?.toLowerCase().includes(s)
    );
  });

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const actionCounts = logs.reduce((acc, l) => { acc[l.action] = (acc[l.action] || 0) + 1; return acc; }, {} as Record<string, number>);
  const filters = ['all', 'coins_add', 'coins_remove', 'xp_add', 'xp_remove', 'item_purchase', 'item_create', 'item_delete'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#141a27] border border-[#1e273a] rounded-2xl text-blue-400">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Audit Logs</h1>
            <p className="text-xs text-slate-400 mt-1">Track administrator and user activity history.</p>
          </div>
        </div>
        <button onClick={() => setActiveTab('overview')} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition">
          <ArrowLeft className="w-3 h-3" /> Back to Overview
        </button>
      </div>

      <div className="bg-[#141a27] border border-[#1e273a] rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-500 shrink-0" />
          <input 
            type="text" 
            placeholder="Search by admin, member, item or details..." 
            value={search} 
            onChange={(e) => { setSearch(e.target.value); setPage(0); }} 
            className="flex-1 bg-[#0e121b] border border-[#1c2333] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" 
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map(f => {
            const countLabel = f === 'all' ? ` (${logs.length})` : actionCounts[f] ? ` (${actionCounts[f]})` : ' (0)';
            const cfg = f === 'all' ? { label: 'All' + countLabel, color: 'text-white' } : { label: (ACTION_CONFIG[f]?.label || f) + countLabel, color: ACTION_CONFIG[f]?.color || 'text-slate-400' };
            return (
              <button 
                key={f} 
                onClick={() => { setFilter(f); setPage(0); }} 
                className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition border ${filter === f ? 'border-blue-500/55 ' + (ACTION_CONFIG[f]?.bg || 'bg-blue-500/10') + ' ' + cfg.color : 'bg-[#0e121b] border-[#1c2333] text-slate-400 hover:border-slate-500'}`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500 text-sm">Loading logs...</div>
      ) : error ? (
        <div className="flex items-center justify-center py-20 text-red-400 text-sm gap-2"><AlertCircle className="w-4 h-4" />{error}</div>
      ) : filtered.length === 0 ? (
        <div className="flex items-center justify-center py-20 text-slate-500 text-sm">No log records found.</div>
      ) : (
        <>
          <div className="space-y-2">
            {paginated.map(log => {
              const cfg = ACTION_CONFIG[log.action] || DEFAULT_CONFIG;
              const Icon = cfg.icon;
              return (
                <div key={log._id} className={`p-4 bg-[#141a27] border ${cfg.border} rounded-xl flex items-start gap-4`}>
                  <div className={`p-2.5 rounded-xl ${cfg.bg} shrink-0`}>
                    <Icon className={`w-4 h-4 ${cfg.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-xs font-bold ${cfg.color}`}>{cfg.label}</span>
                      {log.coins > 0 && <span className="text-xs text-yellow-400 font-semibold">+{log.coins.toLocaleString()} Coins</span>}
                      {log.xp > 0 && <span className="text-xs text-emerald-400 font-semibold">+{log.xp.toLocaleString()} XP</span>}
                      {log.price > 0 && <span className="text-xs text-blue-400 font-semibold">{log.price.toLocaleString()} QC</span>}
                    </div>
                    <p className="text-xs text-slate-400">{log.details || (log.itemName ? `Item: ${log.itemName}` : 'No additional details')}</p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-500">
                      {log.actorName && <span>Admin: <span className="text-slate-300 font-medium">{log.actorName}</span></span>}
                      {log.targetName && <span>Target: <span className="text-slate-300 font-medium">{log.targetName}</span></span>}
                      <span className="flex items-center gap-1 ml-auto"><Clock className="w-3 h-3" />{formatDate(log.createdAt)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="px-4 py-2 bg-[#141a27] border border-[#1e273a] rounded-lg text-xs text-slate-400 hover:text-white disabled:opacity-30 transition">Previous</button>
              <span className="text-xs text-slate-500">{page + 1} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="px-4 py-2 bg-[#141a27] border border-[#1e273a] rounded-lg text-xs text-slate-400 hover:text-white disabled:opacity-30 transition">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}