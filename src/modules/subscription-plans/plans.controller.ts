import { Request, Response } from "express";
import { asyncHandler } from "../../middleware/error-handler.js";
import { ApiResponse } from "../../shared/utils/api-response.js";
import subscriptionPlansService from "./plans.services.js";
import { ValidatePlanInput } from "./plans.schema.js";
import { currentUserId } from "../../shared/utils/helpers.js";

export const getSubscriptionPlans = asyncHandler(
  async (req: Request, res: Response) => {
    const results =
      await subscriptionPlansService.getSubscriptionPlans(req.auth?.user.id)

    ApiResponse.success(res, results.data, results.message);
  },
);


export const validatePlan = asyncHandler(async (req, res) => {
  const input: ValidatePlanInput = res.locals.validated.body;
  const data = await subscriptionPlansService.validatePlan(input, currentUserId(req));
  ApiResponse.success(res, data.data, data.message);
});

export const getSubscriptionPlanById = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const results = await subscriptionPlansService.getSubscriptionPlanById(id as string);
    ApiResponse.success(res, results.data, results.message);
  },
);

export const getOrganizationPlanDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const { organizationId } = req.params;
    const results = await subscriptionPlansService.getOrganizationPlanDetails(organizationId as string);
    ApiResponse.success(res, results.data, results.message);
  },
);