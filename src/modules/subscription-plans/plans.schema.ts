import z from "zod";
import {
  enumSchema,
  uuidSchema,
  zodObjectSchema,
} from "../../shared/schema/index.js";
import { PlanCode } from "./plans.types.js";

export const validatePlanSchema = zodObjectSchema({
  code: enumSchema(Object.values(PlanCode)),
  billingCycle: enumSchema(["monthly", "yearly", "lifetime"]),
  organizationId: uuidSchema().nonempty(),
});

export type ValidatePlanInput = z.infer<typeof validatePlanSchema>;
