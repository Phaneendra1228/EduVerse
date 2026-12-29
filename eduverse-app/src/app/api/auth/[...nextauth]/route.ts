import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import GithubProvider from "next-auth/providers/github";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { hashPassword, verifyPassword, isDemoPassword } from "@/lib/password";

export const authOptions: NextAuthOptions = {
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID || "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
          }),
        ]
      : []),
    ...(process.env.GITHUB_ID && process.env.GITHUB_SECRET
      ? [
          GithubProvider({
            clientId: process.env.GITHUB_ID || "",
            clientSecret: process.env.GITHUB_SECRET || "",
          }),
        ]
      : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        mode: { type: "text" },
        fullName: { type: "text" },
        email: {
          label: "Email",
          type: "text",
          placeholder: "phaneendra@eduverse.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          await dbConnect();
        } catch {
          throw new Error(
            "Account service is temporarily offline. Please try again later.",
          );
        }

        if (
          typeof credentials?.email !== "string" ||
          typeof credentials.password !== "string" ||
          !credentials.password
        ) {
          throw new Error("Missing credentials");
        }

        // Basic email format validation
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(credentials.email)) {
          throw new Error("Invalid email format");
        }

        // Prevent emails with only numbers before the @ symbol (e.g. 123@gmail.com)
        const localPart = credentials.email.split("@")[0];
        if (/^\d+$/.test(localPart)) {
          throw new Error(
            "Numeric-only email addresses are not allowed. Please use a real email.",
          );
        }

        // Prevent common disposable/fake email domains
        const domainPart = credentials.email.split("@")[1].toLowerCase();
        const fakeDomains = [
          "tempmail.com",
          "10minutemail.com",
          "mailinator.com",
          "guerrillamail.com",
          "yopmail.com",
          "throwawaymail.com",
        ];
        if (fakeDomains.includes(domainPart)) {
          throw new Error(
            "Disposable or fake email providers are not allowed. Please use a real email.",
          );
        }

        const password = credentials.password;
        if (typeof password !== "string" || isDemoPassword(password)) {
          throw new Error(
            "This password cannot be used. Contact support for an existing account.",
          );
        }
        let user = await User.findOne({ email: credentials.email }).select(
          "+password +passwordHash",
        );

        if (!user) {
          if (credentials.mode !== "signup")
            throw new Error("Invalid email or password");
          if (password.length < 8 || !credentials.fullName?.trim())
            throw new Error(
              "Enter your name and at least eight password characters.",
            );
          user = await User.create({
            name: credentials.fullName.trim().slice(0, 100),
            email: credentials.email,
            passwordHash: await hashPassword(password),
            role: "student", // Reverted to student as default
          });
        } else {
          if (credentials.mode === "signup")
            throw new Error("Account already exists. Sign in instead.");
          if (user.passwordHash) {
            if (!(await verifyPassword(password, user.passwordHash)))
              throw new Error("Invalid password");
          } else {
            // Upgrade legacy credentials only after a successful sign-in.
            if (user.password !== password || password.startsWith("oauth_"))
              throw new Error("Invalid password");
            const result = await User.updateOne(
              { _id: user._id, password, passwordHash: { $exists: false } },
              {
                $set: { passwordHash: await hashPassword(password) },
                $unset: { password: 1 },
              },
            );
            if (!result.modifiedCount) throw new Error("Please sign in again");
          }
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          sessionVersion: user.sessionVersion || 0,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google" || account?.provider === "github") {
        if (account.provider === "github") {
          if (!account.access_token) return false;
          const emails = await fetch("https://api.github.com/user/emails", {
            headers: {
              Authorization: "Bearer " + account.access_token,
              Accept: "application/vnd.github+json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          });
          if (!emails.ok) return false;
          const rows = await emails.json();
          user.email = rows.find(
            (r: { primary: boolean; verified: boolean }) =>
              r.primary && r.verified,
          )?.email;
        }
        if (!user.email?.trim()) return false;
        if (
          account.provider === "google" &&
          !(profile as { email_verified?: boolean })?.email_verified
        )
          return false;
        user.email = user.email.trim().toLowerCase();
        await dbConnect();
        let dbUser = await User.findOne({ email: user.email });
        if (!dbUser) {
          dbUser = await User.create({
            name: user.name || "User",
            email: user.email || "",
            role: "student",
          });
        }
        (user as any).role = dbUser.role;
        user.id = dbUser._id.toString();
        (user as any).sessionVersion = dbUser.sessionVersion || 0;
      }
      return true;
    },
    async jwt({ token, user, trigger }) {
      if (trigger === "update" && token.email) {
        await dbConnect();
        const current = await User.findOne({ email: token.email }).select(
          "name role",
        );
        if (current) {
          token.name = current.name;
          token.role = current.role;
        }
      }
      if (user) {
        token.role = (user as any).role || "student";
        token.id = user.id;
        token.sessionVersion = (user as any).sessionVersion || 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        await dbConnect();
        const current =
          typeof token.id === "string" &&
          token.email &&
          (await User.findOne({ _id: token.id, email: token.email }).select(
            "sessionVersion role name",
          ));
        if (
          !current ||
          (current.sessionVersion || 0) !== (token.sessionVersion || 0)
        )
          return {
            ...session,
            user: undefined,
            expires: new Date(0).toISOString(),
          };
        session.user.name = current.name;
        token.role = current.role;
        (session.user as any).role = token.role;
        (session.user as any).id = token.id;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // JWT is valid for 24 hours
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
