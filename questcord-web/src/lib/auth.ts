import { NextAuthOptions } from 'next-auth';
import DiscordProvider from 'next-auth/providers/discord';

export const authOptions: NextAuthOptions = {
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      authorization: { params: { scope: 'identify email guilds' } },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }: any) {
      // Mevcut token aktarımı (senin yazdığın)
      session.accessToken = token.accessToken;
      
      // Admin Panelindeki "Oturum Hatası" sorununu çözen ID aktarımı
      if (session?.user) {
        (session.user as any).id = token.sub;
      }
      
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};