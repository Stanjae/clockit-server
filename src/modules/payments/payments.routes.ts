import { Router } from "express";
import { authenticate } from "../../middleware/authentication-middleware.js";
import * as paymentController from "./payments.controller.js";
import { authorizeSystemAdmins } from "../../middleware/authorization.middleware.js";
import { validateDto } from "../../middleware/validateDto.middleware.js";
import { initializePaymentInputSchema } from "./payment.schema.js";

const router = Router();

router.post(
  "/initialize",
  authenticate,
  authorizeSystemAdmins,
  validateDto(initializePaymentInputSchema, "body"),
  paymentController.initializePayment,
);

export default router;
