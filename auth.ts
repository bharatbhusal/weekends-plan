import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { connectToDatabase } from "@/lib/mongodb";
import type { AppUser } from "@/types/user";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.toLowerCase();

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/profile" },
  callbacks: {
    async signIn({ user }) {
      const email = user.email?.toLowerCase();
      if (!email) return false;

      const db = await connectToDatabase();
      const users = db.collection<AppUser>("users");

      await users.updateOne(
        { email },
        {
          $set: {
            name: user.name ?? "",
            avatar: user.image ?? "",
            updatedAt: new Date(),
          },
          $setOnInsert: {
            email,
            role: email === ADMIN_EMAIL ? "admin" : "user",
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );

      // The admin email from the environment always wins.
      if (email === ADMIN_EMAIL) {
        await users.updateOne({ email }, { $set: { role: "admin" } });
      }

      return true;
    },
    async jwt({ token }) {
      const email = token.email?.toLowerCase();
      if (email) {
        const db = await connectToDatabase();
        const dbUser = await db.collection<AppUser>("users").findOne({ email });
        if (dbUser) {
          token.uid = dbUser._id.toString();
          token.role = dbUser.role;
          token.name = dbUser.name || token.name;
          token.picture = dbUser.avatar || token.picture;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.uid === "string" ? token.uid : "";
        session.user.role =
          token.role === "admin" || token.role === "moderator"
            ? token.role
            : "user";
      }
      return session;
    },
  },
});
