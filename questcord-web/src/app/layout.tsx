import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'QuestCord Dashboard',
  description: 'Discord Quests & Economy Management Platform',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased bg-[#0b0e14] text-slate-200">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}