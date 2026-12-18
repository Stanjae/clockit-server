import { db } from "../../../db/index.js";
import {
  organizationSubscriptions,
  subscriptionPayments,
} from "../../../db/schema/subscription-schema.js";
import { AppError } from "../../../middleware/error-handler.js";
import { QUEUE_ACTIONS } from "../../../shared/constants/queue-actions.js";
import { eventActions } from "../../../shared/events/actions.js";
import { eventHandler } from "../../../shared/events/index.js";
import { enqueueEmailJob } from "../../../shared/queue/email.queue.js";
import { SubscriptionPlansRepository } from "../../subscription-plans/plans.repository.js";
import {
  BillingIntervalEnum,
  OrganizationSubscriptionStatus,
  PaymentStatusEnum,
} from "../../subscription-plans/plans.types.js";
import { TInitializePaymentProviderPayload } from "../payments.types.js";

const walletService = {
  initializePayment: async ({
    customer,
    calculatedTotalAmount,
    calculatedGrandTotal,
    checkoutSessionId,
    paymentMethod,
    billingCycle,
    subscriptionPlanCode,
    calculatedExtraEmployeeCount,
  }: TInitializePaymentProviderPayload) => {
    const subscriptionPlan =
      await SubscriptionPlansRepository.getSubscriptionPlanByCode(
        subscriptionPlanCode,
      );
    if (!subscriptionPlan) {
      throw new AppError(404, "Subscription plan not found");
    }
    const now = new Date();
    const periodEnd =
      billingCycle === "yearly"
        ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
        : billingCycle === "monthly"
          ? new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())
          : null;

    const transaction = await db.transaction(async (tx) => {
      const [createdSubscription] = await tx
        .insert(organizationSubscriptions)
        .values({
          organizationId: customer.organizationId,
          planId: subscriptionPlan.id,
          status: OrganizationSubscriptionStatus.ACTIVE,
          billingInterval: billingCycle as BillingIntervalEnum,
          baseAmount: calculatedTotalAmount,
          extraEmployeeAmount: calculatedExtraEmployeeCount,
          includedEmployees: subscriptionPlan.includedEmployees,
          billedEmployeeCount:
            calculatedExtraEmployeeCount + subscriptionPlan.includedEmployees,
          currency: subscriptionPlan.currency,
          startedAt: now,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        })
        .returning();

      if (!createdSubscription) {
        throw new AppError(500, "Failed to create organization subscription");
      }

      const [createdPayment] = await tx
        .insert(subscriptionPayments)
        .values({
          subscriptionId: createdSubscription.id,
          amount: Math.round(calculatedGrandTotal),
          currency: subscriptionPlan.currency,
          status: PaymentStatusEnum.SUCCESSFUL,
          provider: paymentMethod,
          providerReference: `wallet_${crypto.randomUUID()}`,
          paidAt: now,
        })
        .returning();

      if (!createdPayment) {
        throw new AppError(500, "Failed to create subscription payment");
      }

      return { payment: createdPayment };
    });

    eventHandler.emit(eventActions.ACTIVATE_ORGANIZATION, {
      organizationId: customer.organizationId,
      userId: customer.id as string,
    });

    await enqueueEmailJob(QUEUE_ACTIONS.SEND_SUBSCRIPTION_PAYMENT_RECEIPT, {
      name: customer.name,
      to: customer.email,
      meta: {
        total: calculatedGrandTotal,
        billingCycle: billingCycle,
        extraEmployeeCount: calculatedExtraEmployeeCount,
        paymentMethod: paymentMethod,
        plan: subscriptionPlan.code,
      },
    });

    return {
      paymentUrl: `wallet://pay?checkoutSessionId=${checkoutSessionId}`,
      accessCode: transaction.payment.providerReference,
      status: "successful" as const,
    };
  },
};

export default walletService;
