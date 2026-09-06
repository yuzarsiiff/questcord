'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import AuditLogs from '@/components/dashboard/AuditLogs';

export default function AuditLogsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { data: session } = useSession();

  return (
    <AuditLogs 
      guildId={guildId} 
      session={session} 
      setActiveTab={() => {}} 
    />
  );
}