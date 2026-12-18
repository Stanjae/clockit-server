import type { Request, Response, NextFunction } from "express";
import { db } from "../db/index.js";
import { user } from "../db/schema/auth-schema.js";
import { eq } from "drizzle-orm";
import { ApiResponse } from "../shared/utils/api-response.js";


export async function authorizeSystemAdmins(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const session = req?.auth;
    const currentUser = await db
      .select({ isSystemAdmin: user.isSystemAdmin })
      .from(user)
      .where(eq(user.id, session?.user.id as string))
      .limit(1);


   if(currentUser.length === 0 || !currentUser[0].isSystemAdmin) {
     return ApiResponse.forbidden(res, "Forbidden");
   }

    next();
  } catch (error) {
    next(error);
  }
}
