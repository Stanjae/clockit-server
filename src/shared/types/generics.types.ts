import { Request } from "express";
import { auth } from "../../lib/auth.js";
import { OrganizationSubscriptionStatus } from "../../modules/subscription-plans/plans.types.js";

export interface AuthenticatedRequest extends Request {
  auth: {
    user: typeof auth.$Infer.Session.user;
    session: typeof auth.$Infer.Session.session;
  };
}

export interface CheckoutSubscription {
  status: OrganizationSubscriptionStatus;
  organizationId: string;
  code: string;
  ownerId: string;
  billingCycle: string;
}
