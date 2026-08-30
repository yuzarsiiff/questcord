import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '../auth/[...nextauth]/route';
import axios from 'axios';

// Discord İzin Bitleri: ADMINISTRATOR = 0x8, MANAGE_GUILD = 0x20
const ADMIN_PERMISSION = 0x8;
const MANAGE_GUILD_PERMISSION = 0x20;

export async function GET() {
  const session: any = await getServerSession(authOptions);

  if (!session || !session.accessToken) {
    return NextResponse.json({ success: false, error: 'Oturum açılmamış.' }, { status: 401 });
  }

  try {
    // 1. Kullanıcının Discord sunucularını Discord API'den çek
    const userGuildsRes = await axios.get('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
    });

    // 2. Botumuzun bulunduğu sunucuları kendi Express API'mizden çek
    const botGuildsRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/guilds`);
    const botGuildIds = new Set((botGuildsRes.data.guilds || []).map((g: any) => g.id));

    // 3. Filtreleme: Kullanıcının yönetici olduğu VE botun da bulunduğu sunucular
    const userGuilds = userGuildsRes.data || [];
    const mutualAdminGuilds = userGuilds
      .filter((g: any) => {
        const permissions = BigInt(g.permissions);
        const isAdmin = (permissions & BigInt(ADMIN_PERMISSION)) === BigInt(ADMIN_PERMISSION);
        const isManager = (permissions & BigInt(MANAGE_GUILD_PERMISSION)) === BigInt(MANAGE_GUILD_PERMISSION);
        return (isAdmin || isManager) && botGuildIds.has(g.id);
      })
      .map((g: any) => ({
        id: g.id,
        name: g.name,
        icon: g.icon 
          ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png` 
          : 'https://cdn.discordapp.com/embed/avatars/0.png',
        hasBot: true,
      }));

    return NextResponse.json({ success: true, guilds: mutualAdminGuilds });
  } catch (error: any) {
    console.error('Sunucu yetki kontrol hatası:', error.response?.data || error.message);
    return NextResponse.json({ success: false, error: 'Sunucular yüklenirken hata oluştu.' }, { status: 500 });
  }
}