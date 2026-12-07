import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { env } from "../config/env.js";
import { db } from "../db/index.js";
import { sendVerificationEmail } from "../shared/email-templates/index.js";
import { customSession } from "better-auth/plugins";
import { createAuthMiddleware } from "better-auth/api";
import { organization } from "../db/schema/organization-schema.js";
import { eq } from "drizzle-orm";

async function hasCreatedOrganization(userId: string): Promise<boolean> {
  const organizations = await db
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.userId, userId))
    .limit(1);

  return organizations.length > 0;
}

export const auth = betterAuth({
  appName: "Clockit",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.WEB_ORIGIN],
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },

  user: {
    additionalFields: {
      isSystemAdmin: {
        type: "boolean",
        required: false,
        input: false,
        defaultValue: true,
      },
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,

    sendVerificationEmail: async ({ user, token }) => {
      await sendVerificationEmail(user.email, user.name, token);
    },
  },

  advanced: {
    disableOriginCheck: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // Refresh daily
  },
  rateLimit: {
    enabled: true,
    window: 10, // time window in seconds
    max: 100, // max requests in the window
  },

  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email" || !ctx.context.newSession) {
        return;
      }

      const response = ctx.context.returned;
      if (!response || typeof response !== "object" || !("user" in response)) {
        throw new Error("Unexpected sign-in response");
      }

      return ctx.json({
        ...response,
        hasCreatedOrganization: await hasCreatedOrganization(ctx.context.newSession.user.id),
      });
    }),
  },

  plugins: [
    customSession(async ({ user, session }) => {
      return {
        user,
        session,
        hasCreatedOrganization: await hasCreatedOrganization(user.id),
      };
    }),
  ],
});

/* import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { passkey } from "@better-auth/passkey";

import { db } from "../db/index.js";
import { env } from "../config/env.js";

export const auth = betterAuth({

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },

  emailVerification: {
    sendOnSignUp: true,

    sendVerificationEmail: async ({ user, url }) => {
      // Integrate your email provider here.
      // Send user a verification email containing url.
    },
  },

  plugins: [
    passkey({
      rpID: env.WEBAUTHN_RP_ID,
      rpName: "Clockit",
      origin: env.WEB_ORIGIN,
    }),
  ],

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,     // Refresh daily
  },
}); */
