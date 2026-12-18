import type { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import type { ZodType } from "zod";
import { ApiResponse } from "../shared/utils/api-response.js";

type RequestSource = "body" | "params" | "query";

export function validateDto(schema: ZodType, source: RequestSource = "body"): RequestHandler {
  return async (req, res, next) => {
    const result = await schema.safeParseAsync(req[source]);

    if (!result.success) {
      ApiResponse.error(
        res,
        "Validation failed",
        StatusCodes.BAD_REQUEST,
        result.error.issues.map((issue) => ({
          field: issue.path.length ? issue.path.map(String).join(".") : source,
          message: issue.message,
        })),
      );
      return;
    }

    res.locals.validated = {
      ...res.locals.validated,
      [source]: result.data,
    };
    next();
  };
}