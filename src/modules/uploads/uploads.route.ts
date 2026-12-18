import { Router } from "express";
import { authenticate } from "../../middleware/authentication-middleware.js";
import { uploadMiddleware } from "../../middleware/upload.middleware.js";
import * as uploadsController from "./uploads.controller.js";

const router = Router();


router.post(
  "/",
  authenticate,
  uploadMiddleware,
  uploadsController.uploadFiles
);

export default router;
