import { Router } from "express";
import * as PlansController from "./plans.controller.js";
import {
  authenticate,
  optionallyAuthenticate,
} from "../../middleware/authentication-middleware.js";
import { authorizeSystemAdmins } from "../../middleware/authorization.middleware.js";
import { validateDto } from "../../middleware/validateDto.middleware.js";
import { validatePlanSchema } from "./plans.schema.js";

const router = Router();

router.get("/", optionallyAuthenticate, PlansController.getSubscriptionPlans);

router.post(
  "/validate-plan",
  authenticate,
  authorizeSystemAdmins,
  validateDto(validatePlanSchema),
  PlansController.validatePlan,
);

router.get("/:id", optionallyAuthenticate, PlansController.getSubscriptionPlanById);

router.get("/organization-plan-details/:organizationId", authenticate, authorizeSystemAdmins, PlansController.getOrganizationPlanDetails);

export default router;
