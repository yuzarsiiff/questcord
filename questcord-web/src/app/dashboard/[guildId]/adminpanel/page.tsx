'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import AdminPanel from '@/components/dashboard/AdminPanel';
import { RotateCw } from 'lucide-react';

export default function AdminPanelPage() {
  const { guildId } = useParams() as { guildId: string };
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get(`/guilds/${guildId}/users`);
        if (res.data.success) {
          setUsers(res.data.data);
        }
      } catch (err) {
        console.error('Kullanıcılar çekilemedi:', err);
      } finally {
        setLoading(false);
      }
    };
    if (guildId) fetchUsers();
  }, [guildId]);

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <RotateCw className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <AdminPanel 
      guildId={guildId} 
      users={users} 
      setUsers={setUsers} 
      setActiveTab={() => {}} // Artık sekmeler URL ile değiştiği için bu prop boş kalabilir
    />
  );
}