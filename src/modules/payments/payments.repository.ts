import { AppError } from "../../middleware/error-handler.js";
import {
  AuthenticatedRequest,
  CheckoutSubscription,
} from "../../shared/types/generics.types.js";
import { redisGet } from "../../shared/utils/helpers.js";
import { SubscriptionPlansRepository } from "../subscription-plans/index.js";
import { InitializePaymentInput } from "./payment.schema.js";
import { getPaymentProvider } from "./payments.utils.js";

export class PaymentRepository {
  static ANNUAL_BILLING_MULTIPLIER = 0.8;
  static async initializePayment(
    inputDto: InitializePaymentInput,
    user: AuthenticatedRequest["auth"]["user"] | undefined,
  ) {
    const checkoutSession = await redisGet<CheckoutSubscription>(
      inputDto.checkoutKey,
    );
    if (!checkoutSession) {
      throw new AppError(404, "Checkout session not found");
    }

    const subscriptionPlan =
      await SubscriptionPlansRepository.getSubscriptionPlanByCode(
        checkoutSession.code,
      );
    if (!subscriptionPlan) {
      throw new AppError(404, "Subscription plan not found");
    }

    const totalAmount =
      checkoutSession?.billingCycle === "monthly"
        ? Number(subscriptionPlan.amount)
        : Number(subscriptionPlan.amount) *
          12 *
          PaymentRepository.ANNUAL_BILLING_MULTIPLIER;

    const totalVAT = totalAmount ? totalAmount * 0.075 : 0;

    const addonTotal =
      checkoutSession?.billingCycle === "monthly"
        ? inputDto.extraEmployeeCount *
          Number(subscriptionPlan.extraEmployeeAmount)
        : inputDto.extraEmployeeCount *
          Number(subscriptionPlan.extraEmployeeAmount) *
          12 *
          PaymentRepository.ANNUAL_BILLING_MULTIPLIER;

    const grandTotal = Number(totalAmount) + totalVAT + addonTotal;

    const paymentProvider = getPaymentProvider(inputDto.paymentMethod);

    if (!paymentProvider) {
      throw new AppError(500, "Payment method not implemented yet");
    }

    const providerResult = await paymentProvider.initializePayment({
      customer: {
        id: user?.id as string,
        email: user?.email as string,
        organizationId: checkoutSession.organizationId,
        name: user?.name as string,
      },
      checkoutSessionId: inputDto.checkoutKey,
      subscriptionPlanCode: subscriptionPlan.code,
      paymentMethod: inputDto.paymentMethod,
      billingCycle: checkoutSession.billingCycle,
      calculatedGrandTotal: Math.round(grandTotal),
      calculatedTotalAmount: totalAmount,
      calculatedAddonTotal: addonTotal,
      calculatedVAT: totalVAT,
      calculatedExtraEmployeeCount: inputDto.extraEmployeeCount,
    });

    if (!providerResult) {
      throw new AppError(500, "Payment initialization failed");
    }

    return {
      paymentUrl: providerResult.paymentUrl,
      accessCode: providerResult.accessCode,
      checkoutSessionId: inputDto.checkoutKey,
      paymentMethod: inputDto.paymentMethod,
    };
  }
}
