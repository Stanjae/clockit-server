import { Request, Response } from "express";
import { asyncHandler } from "../../middleware/error-handler.js";
import { ApiResponse } from "../../shared/utils/api-response.js";
import { InitializePaymentInput } from "./payment.schema.js";
import { paymentService } from "./payment.service.js";

export const initializePayment = asyncHandler(
  async (req: Request, res: Response) => {
    const inputDto = res.locals.validated.body as InitializePaymentInput;
    const results = await paymentService.initializePayment(inputDto, req.auth?.user)
    ApiResponse.success(res, results.data, results.message);
  },
);
