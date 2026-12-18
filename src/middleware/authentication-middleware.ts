import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";
import { ApiResponse } from "../shared/utils/api-response.js";

export async function optionallyAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (session) {
      req.auth = { user: session.user, session: session.session };
    }

    next();
  } catch (error) {
    next(error);
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return ApiResponse.unauthorized(res, 'Authentication required');
    }

    req.auth = {
      user: session.user,
      session: session.session,
    };

    next();
  } catch (error) {
    next(error);
  }
}
