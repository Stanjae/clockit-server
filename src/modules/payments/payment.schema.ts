import { enumSchema, numberSchema, stringSchema, zodObjectSchema } from "../../shared/schema/index.js";
import { z } from "zod";
import { TPaymentMethod } from "./payments.types.js";

export const initializePaymentInputSchema = zodObjectSchema({
  checkoutKey: stringSchema().nonempty(),
  extraEmployeeCount: numberSchema().nonnegative(),
  paymentMethod: enumSchema([...Object.values(TPaymentMethod)]),
});


export type InitializePaymentInput = z.infer<typeof initializePaymentInputSchema>;