'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function SettingsPage() {
  const { guildId } = useParams() as { guildId: string };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Server Settings</h2>
          <p className="text-xs text-slate-400 mt-1">Sunucuya özel bot yapılandırmaları.</p>
        </div>
        <Link 
          href={`/dashboard/${guildId}`}
          className="text-xs text-slate-400 hover:text-white"
        >
          ← Geri Dön
        </Link>
      </div>

      <div className="bg-[#0e121b] border border-[#1c2333] rounded-2xl p-6 text-center text-slate-400 text-xs">
        Genel bot ayarları çok yakında buradan yönetilebilecektir.
      </div>
    </div>
  );
}