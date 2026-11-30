import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import argon2 from "argon2";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLogin,
} from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

class RateLimitError extends CredentialsSignin {
  code = "rate_limited";
}

class InactiveAccountError extends CredentialsSignin {
  code = "inactive_account";
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.trim().toLowerCase();
        const password = parsed.data.password;

        const rateLimit = await checkLoginRateLimit(email);
        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            department: true,
            passwordHash: true,
            mustChangePassword: true,
            active: true,
          },
        });

        if (!rateLimit.allowed) {
          if (user) {
            await logAudit({
              actorId: user.id,
              action: "LOGIN_FAILURE",
              entity: "User",
              entityId: user.id,
              metadata: { email, reason: "RATE_LIMITED" },
            });
          }
          throw new RateLimitError();
        }

        if (!user) {
          await recordFailedLogin(email);
          return null;
        }

        if (!user.active) {
          await logAudit({
            actorId: user.id,
            action: "LOGIN_FAILURE",
            entity: "User",
            entityId: user.id,
            metadata: { email, reason: "INACTIVE_USER" },
          });
          throw new InactiveAccountError();
        }

        const validPassword = await argon2.verify(user.passwordHash, password);
        if (!validPassword) {
          const failure = await recordFailedLogin(email);
          await logAudit({
            actorId: user.id,
            action: "LOGIN_FAILURE",
            entity: "User",
            entityId: user.id,
            metadata: {
              email,
              reason: failure.locked ? "LOCKED_AFTER_ATTEMPTS" : "INVALID_PASSWORD",
            },
          });
          if (failure.locked) {
            throw new RateLimitError();
          }
          return null;
        }

        await clearLoginRateLimit(email);
        await logAudit({
          actorId: user.id,
          action: "LOGIN_SUCCESS",
          entity: "User",
          entityId: user.id,
          metadata: { email, role: user.role },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.id) {
        await logAudit({
          actorId: message.token.id as string,
          action: "LOGOUT",
          entity: "User",
          entityId: message.token.id as string,
          metadata: {},
        });
      }
    },
  },
});
