import { and, desc, eq, exists, getTableColumns } from "drizzle-orm";
import { organization } from "../../db/schema/organization-schema.js";
import {
  organizationSubscriptions,
  subscriptionPayments,
  subscriptionPlans,
} from "../../db/schema/subscription-schema.js";
import { db } from "../../db/index.js";
import { ValidatePlanInput } from "./plans.schema.js";
import { AppError } from "../../middleware/error-handler.js";
import {
  OrganizationSubscriptionStatus,
  PaymentStatusEnum,
  PlanCode,
} from "./plans.types.js";
import { redisGet, redisSet } from "../../shared/utils/helpers.js";

export class SubscriptionPlansRepository {
  static async getSubscriptionPlans(ownerId?: string) {
    if (ownerId === undefined) {
      return db.query.subscriptionPlans.findMany();
    }

    const activeSubscription = db
      .select({ id: organizationSubscriptions.id })
      .from(organizationSubscriptions)
      .innerJoin(
        organization,
        eq(organization.id, organizationSubscriptions.organizationId),
      )
      .where(
        and(
          eq(organizationSubscriptions.planId, subscriptionPlans.id),
          eq(
            organizationSubscriptions.status,
            OrganizationSubscriptionStatus.ACTIVE,
          ),
          eq(organization.userId, ownerId),
        ),
      );

    return db
      .select({
        ...getTableColumns(subscriptionPlans),
        hasActiveSubscription: exists(activeSubscription),
      })
      .from(subscriptionPlans);
  }

  static async validatePlan(input: ValidatePlanInput, ownerId: string) {
    const doesPlanExist = await db.query.subscriptionPlans.findFirst({
      where: eq(subscriptionPlans.code, input.code),
    });

    if (!doesPlanExist) {
      throw new AppError(404, "Plan does not exist");
    }

    if (input.code === PlanCode.FREE) {
      const hasActiveSubscription =
        await db.query.organizationSubscriptions.findFirst({
          where: and(
            eq(organizationSubscriptions.planId, doesPlanExist.id),
            eq(
              organizationSubscriptions.status,
              OrganizationSubscriptionStatus.ACTIVE,
            ),
          ),
        });

      if (hasActiveSubscription) {
        throw new AppError(
          400,
          "You are assigned to only one free subscription per account",
        );
      }
    }

    if ([PlanCode.STARTER, PlanCode.BUSINESS].includes(input.code)) {
      const hasActiveSubscription =
        await db.query.organizationSubscriptions.findFirst({
          where: and(
            eq(organizationSubscriptions.planId, doesPlanExist.id),
            eq(
              organizationSubscriptions.status,
              OrganizationSubscriptionStatus.ACTIVE,
            ),
            eq(organizationSubscriptions.organizationId, input.organizationId),
          ),
        });

      if (hasActiveSubscription) {
        throw new AppError(
          400,
          "You are have an active subscription for this plan.",
        );
      }
    }

    // create a checkout Id and store it in Redis for later verification
    const checkoutKey = `checkout_${ownerId}_${input.organizationId}:${input.code}`;

    // check if a checkout session already exists for this key
    const existingCheckout = await redisGet<string>(checkoutKey);
    if (existingCheckout) {
      return checkoutKey;
    }

    // store the checkout session in Redis with a TTL of 10 minutes
    await redisSet(
      checkoutKey,
      {
        status: OrganizationSubscriptionStatus.PENDING,
        organizationId: input.organizationId,
        code: input.code,
        ownerId: ownerId,
        billingCycle: input.billingCycle,
      },
      10 * 60,
    );

    return checkoutKey;
  }

  static async getSubscriptionPlanById(id: string) {
    return db.query.subscriptionPlans.findFirst({
      where: and(eq(subscriptionPlans.id, id)),
    });
  }

  static async getSubscriptionPlanByCode(code: string) {
    return db.query.subscriptionPlans.findFirst({
      where: eq(subscriptionPlans.code, code),
    });
  }

  static async getOrganizationPlanDetails(organizationId: string) {
    return db
      .select({
        subscription: organizationSubscriptions,
        organization,
        paymentReference: subscriptionPayments.providerReference,
        plan: subscriptionPlans,
      })
      .from(organizationSubscriptions)
      .innerJoin(
        organization,
        eq(organization.id, organizationSubscriptions.organizationId),
      ).innerJoin(
        subscriptionPlans,
        eq(subscriptionPlans.id, organizationSubscriptions.planId),
      )
      .leftJoin(
        subscriptionPayments,
        and(
          eq(subscriptionPayments.subscriptionId, organizationSubscriptions.id),
          eq(subscriptionPayments.status, PaymentStatusEnum.SUCCESSFUL),
        ),
      )
      .where(
        and(
          eq(organizationSubscriptions.organizationId, organizationId),
          eq(
            organizationSubscriptions.status,
            OrganizationSubscriptionStatus.ACTIVE,
          ),
        ),
      )
      .orderBy(desc(subscriptionPayments.createdAt))
      .limit(1);
  }
}
