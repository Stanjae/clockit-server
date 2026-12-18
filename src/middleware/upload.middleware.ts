import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { AppError } from "./error-handler.js";
import { MAX_FILE_SIZE, MAX_FILES } from "../modules/uploads/uploads.schema.js";


const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE + 1, files: MAX_FILES, fields: 0 },
}).array("files", MAX_FILES);

export async function uploadMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
 upload(req, res, (error) => {
       if (error instanceof multer.MulterError) {
         next(
           new AppError(
             error.code === "LIMIT_FILE_SIZE" ? 413 : 400,
             error.message,
           ),
         );
         return;
       }
       next(error);
     });
}