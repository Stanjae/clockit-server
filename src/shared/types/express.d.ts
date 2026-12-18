// src/shared/types/express.d.ts
import type { auth } from "../../lib/auth.js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        user: typeof auth.$Infer.Session.user;
        session: typeof auth.$Infer.Session.session;
      };
    }
  }
}

export {};
