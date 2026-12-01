import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  _next,
) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
};
