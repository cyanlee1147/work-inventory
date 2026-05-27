import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId:     process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/login',
  },
  debug: true,
  callbacks: {
    async signIn({ user, account }) {
      console.log('signIn callback:', user?.email)
      return true
    },
    async session({ session, token }) {
      console.log('session callback:', session?.user?.email)
      return session
    },
    async jwt({ token, user }) {
      return token
    },
    async redirect({ url, baseUrl }) {
      console.log('redirect:', url, baseUrl)
      return baseUrl
    },
  },
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }